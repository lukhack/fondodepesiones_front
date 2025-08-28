# README — Despliegue del **Frontend Angular** en **AWS ECS Fargate** con **CloudFormation**

Este documento (único archivo) explica cómo **construir**, **dockerizar** y **desplegar** el frontend de FondoPensión en **AWS ECS Fargate** usando **CloudFormation**, quedando detrás de un **Application Load Balancer (ALB)**.  
Incluye dentro de este README los ejemplos de `Dockerfile`, `nginx.conf` y la plantilla `CloudFormation` para que puedas copiarlos si los necesitas.

> Usa el `apiUrl` del backend (ALB/URL pública) en los **environments de Angular** en tiempo de build.

---

## 0) Requisitos

- Node 18+ y npm
- Docker
- AWS CLI configurado (`aws configure`)
- Una VPC con **2+ subnets públicas** (o privadas con NAT)
- Permisos para crear: ECR, IAM roles, ECS, ALB, SecurityGroups, CloudWatch Logs, CloudFormation

---

## 1) Configurar `apiUrl` (Angular environments)

Asegúrate de **no usar `config.json`** y de que el frontend lee el backend desde `environment`:

`src/environments/environment.ts` (dev):
```ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080'
};
```

`src/environments/environment.prod.ts` (prod – cambia por el ALB del backend):
```ts
export const environment = {
  production: true,
  apiUrl: 'https://BACKEND-ALB-DNS-OR-URL'
};
```

> Cuando despliegues el backend, actualiza aquí el `apiUrl` con el **DNS del ALB** del backend (p.ej. `http://btg-back-alb-123456.sa-east-1.elb.amazonaws.com`).

---

## 2) Archivos de contenedor (referencia)

### `Dockerfile` (multi-stage: build + Nginx)
```Dockerfile
# ===== STAGE 1: build angular =====
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Build en modo producción
RUN npm run build

# ===== STAGE 2: nginx static =====
FROM nginx:1.25-alpine
# Nginx conf para SPA
COPY nginx.conf /etc/nginx/conf.d/default.conf
# Copia build de Angular (ajusta si tu outputPath difiere)
COPY --from=build /app/dist/fondopension-frontend /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### `nginx.conf` (SPA fallback)
```nginx
server {
  listen 80;
  server_name _;

  root /usr/share/nginx/html;
  index index.html;

  # Caching estático básico
  location ~* \.(?:js|css|png|jpg|jpeg|gif|ico|svg)$ {
    try_files $uri =404;
    expires 7d;
    access_log off;
  }

  # Angular SPA fallback
  location / {
    try_files $uri $uri/ /index.html;
  }
}
```

---

## 3) Build y Push a ECR

```bash
# 1) Compila Angular (opcional; el Dockerfile ya ejecuta el build)
npm ci
npm run build

# 2) Crea repositorio ECR (una sola vez)
AWS_REGION=sa-east-1
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
REPO_NAME=fondopension-frontend

aws ecr create-repository --repository-name $REPO_NAME --region $AWS_REGION || true

# 3) Login ECR + build + push
aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com

IMAGE=$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$REPO_NAME:latest
docker build -t $IMAGE .
docker push $IMAGE
```

> Para versionar: usa `:$GIT_SHA` o `:v1.0.0` y pásalo al parámetro `ImageTag` al desplegar.

---

## 4) Plantilla **CloudFormation** (ECS Fargate + ALB)

Copia el siguiente YAML en un archivo `cloudformation/frontend-fargate.yaml` en tu repo:

```yaml
AWSTemplateFormatVersion: '2010-09-09'
Description: Frontend FondoPensión - ECS Fargate + ALB

Parameters:
  ServiceName:
    Type: String
    Default: fondopension-frontend
  VpcId:
    Type: AWS::EC2::VPC::Id
    Description: VPC donde desplegar
  PublicSubnets:
    Type: List<AWS::EC2::Subnet::Id>
    Description: Subnets (públicas o privadas con NAT)
  EcrRepoName:
    Type: String
    Default: fondopension-frontend
  ImageTag:
    Type: String
    Default: latest
  DesiredCount:
    Type: Number
    Default: 2
  ContainerPort:
    Type: Number
    Default: 80
  HealthCheckPath:
    Type: String
    Default: /

Resources:
  LogGroup:
    Type: AWS::Logs::LogGroup
    Properties:
      LogGroupName: !Sub /ecs/${ServiceName}
      RetentionInDays: 14

  Cluster:
    Type: AWS::ECS::Cluster
    Properties:
      ClusterName: !Ref ServiceName

  ExecutionRole:
    Type: AWS::IAM::Role
    Properties:
      RoleName: !Sub ${ServiceName}-exec
      AssumeRolePolicyDocument:
        Version: "2012-10-17"
        Statement:
          - Effect: Allow
            Principal: { Service: ecs-tasks.amazonaws.com }
            Action: sts:AssumeRole
      ManagedPolicyArns:
        - arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy

  TaskRole:
    Type: AWS::IAM::Role
    Properties:
      RoleName: !Sub ${ServiceName}-task
      AssumeRolePolicyDocument:
        Version: "2012-10-17"
        Statement:
          - Effect: Allow
            Principal: { Service: ecs-tasks.amazonaws.com }
            Action: sts:AssumeRole

  TaskDefinition:
    Type: AWS::ECS::TaskDefinition
    Properties:
      Family: !Ref ServiceName
      Cpu: "256"
      Memory: "512"
      NetworkMode: awsvpc
      RequiresCompatibilities: [FARGATE]
      ExecutionRoleArn: !GetAtt ExecutionRole.Arn
      TaskRoleArn: !GetAtt TaskRole.Arn
      ContainerDefinitions:
        - Name: web
          Image: !Sub "${AWS::AccountId}.dkr.ecr.${AWS::Region}.amazonaws.com/${EcrRepoName}:${ImageTag}"
          PortMappings: [{ ContainerPort: !Ref ContainerPort }]
          Essential: true
          LogConfiguration:
            LogDriver: awslogs
            Options:
              awslogs-group: !Ref LogGroup
              awslogs-region: !Ref AWS::Region
              awslogs-stream-prefix: web
          HealthCheck:
            Command: ["CMD-SHELL", !Sub "curl -f http://localhost:${ContainerPort}${HealthCheckPath} || exit 1"]
            Interval: 30
            Timeout: 5
            Retries: 3
            StartPeriod: 20

  SGAlb:
    Type: AWS::EC2::SecurityGroup
    Properties:
      GroupDescription: ALB SG
      VpcId: !Ref VpcId
      SecurityGroupIngress:
        - IpProtocol: tcp
          FromPort: 80
          ToPort: 80
          CidrIp: 0.0.0.0/0

  SGService:
    Type: AWS::EC2::SecurityGroup
    Properties:
      GroupDescription: Service SG
      VpcId: !Ref VpcId
      SecurityGroupIngress:
        - IpProtocol: tcp
          FromPort: !Ref ContainerPort
          ToPort: !Ref ContainerPort
          SourceSecurityGroupId: !Ref SGAlb

  ALB:
    Type: AWS::ElasticLoadBalancingV2::LoadBalancer
    Properties:
      Name: !Sub ${ServiceName}-alb
      Scheme: internet-facing
      Type: application
      IpAddressType: ipv4
      SecurityGroups: [!Ref SGAlb]
      Subnets: !Ref PublicSubnets

  TargetGroup:
    Type: AWS::ElasticLoadBalancingV2::TargetGroup
    Properties:
      Name: !Sub ${ServiceName}-tg
      Port: !Ref ContainerPort
      Protocol: HTTP
      TargetType: ip
      VpcId: !Ref VpcId
      HealthCheckEnabled: true
      HealthCheckPath: !Ref HealthCheckPath
      Matcher: { HttpCode: "200-399" }

  Listener:
    Type: AWS::ElasticLoadBalancingV2::Listener
    Properties:
      LoadBalancerArn: !Ref ALB
      Port: 80
      Protocol: HTTP
      DefaultActions:
        - Type: forward
          TargetGroupArn: !Ref TargetGroup

  Service:
    Type: AWS::ECS::Service
    DependsOn: Listener
    Properties:
      ServiceName: !Ref ServiceName
      Cluster: !Ref Cluster
      LaunchType: FARGATE
      DesiredCount: !Ref DesiredCount
      NetworkConfiguration:
        AwsvpcConfiguration:
          AssignPublicIp: ENABLED
          Subnets: !Ref PublicSubnets
          SecurityGroups: [!Ref SGService]
      LoadBalancers:
        - TargetGroupArn: !Ref TargetGroup
          ContainerName: web
          ContainerPort: !Ref ContainerPort
      TaskDefinition: !Ref TaskDefinition

Outputs:
  AlbDNS:
    Description: URL pública del frontend
    Value: !GetAtt ALB.DNSName
```

---

## 5) Obtener parámetros (VPC/Subnets)

```bash
# VPC por defecto
VPC_ID=$(aws ec2 describe-vpcs --filters Name=isDefault,Values=true --query "Vpcs[0].VpcId" --output text)

# Subnets públicas (toma 2 ó más)
SUBNETS=$(aws ec2 describe-subnets --filters Name=vpc-id,Values=$VPC_ID Name=map-public-ip-on-launch,Values=true           --query "Subnets[].SubnetId" --output text)
echo $VPC_ID
echo $SUBNETS
```

---

## 6) Desplegar con CloudFormation

```bash
AWS_REGION=sa-east-1
STACK=fp-frontend
TEMPLATE=cloudformation/frontend-fargate.yaml
VPC_ID=YOUR_VPC_ID
# Usa 2 o más Subnets separadas por comas
SUBNETS="subnet-aaa,subnet-bbb"
REPO_NAME=fondopension-frontend
IMAGE_TAG=latest
COUNT=2

aws cloudformation deploy   --region $AWS_REGION   --stack-name $STACK   --capabilities CAPABILITY_NAMED_IAM   --template-file $TEMPLATE   --parameter-overrides       ServiceName=fondopension-frontend       VpcId=$VPC_ID       PublicSubnets=$SUBNETS       EcrRepoName=$REPO_NAME       ImageTag=$IMAGE_TAG       DesiredCount=$COUNT       ContainerPort=80       HealthCheckPath=/

# Obtener DNS del ALB:
aws cloudformation describe-stacks --stack-name $STACK   --query "Stacks[0].Outputs[?OutputKey=='AlbDNS'].OutputValue" --output text
```

Abre en el navegador: `http://ALB-DNS-QUE-RETORNA-EL-COMANDO/`

---

## 7) CORS en el backend

En tu backend, agrega el **origen** del **ALB del frontend** a la variable de CORS (ej. `origens.urls`).  
Ejemplo:
```
http://btg-front-alb-123456.sa-east-1.elb.amazonaws.com
```

---

## 8) Actualizar versión (redeploy)

```bash
# Build & push nueva imagen
IMAGE_TAG=v1.0.1
IMAGE=$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$REPO_NAME:$IMAGE_TAG
docker build -t $IMAGE .
docker push $IMAGE

# Actualizar stack con el nuevo tag
aws cloudformation deploy   --region $AWS_REGION   --stack-name $STACK   --capabilities CAPABILITY_NAMED_IAM   --template-file $TEMPLATE   --parameter-overrides VpcId=$VPC_ID PublicSubnets=$SUBNETS       EcrRepoName=$REPO_NAME ImageTag=$IMAGE_TAG DesiredCount=$COUNT
```

ECS reemplazará tareas de forma rolling detrás del ALB sin downtime (si `DesiredCount>=2`).

---

## 9) Limpieza

```bash
aws cloudformation delete-stack --stack-name $STACK --region $AWS_REGION
aws ecr delete-repository --repository-name $REPO_NAME --force --region $AWS_REGION
```

---

## 10) Problemas comunes

- **NG0201 `_HttpClient`** → falta `provideHttpClient()` en `main.ts` del frontend.
- **CORS** → añade el dominio del **ALB del frontend** en el backend.
- **404 al refrescar** → `nginx.conf` con `try_files ... /index.html`.
- **TargetGroup UNHEALTHY** → revisa `HealthCheckPath` (por SPA suele ser `/`) y `ContainerPort=80`.
- **ECR pull denied** → revisa login, permisos y tag.
- **Sin Internet** en tareas → si usas subnets **privadas**, usa NAT o subnets públicas con `AssignPublicIp=ENABLED`.

---

### Sugerencia de estructura

```
frontend/
├─ src/...
├─ Dockerfile
├─ nginx.conf
└─ cloudformation/
   └─ frontend-fargate.yaml
```
