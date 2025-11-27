# Deployment Guide

## Overview

This guide covers deploying the Gold Standard NestJS application to various environments.

---

## Prerequisites

- Node.js 20+
- Docker & Docker Compose
- MongoDB 7+
- Redis 7+
- (Optional) Kubernetes cluster

---

## Environment Variables

Create `.env` file from `.env.example`:

```bash
cp .env.example .env
```

### Required Variables

```bash
NODE_ENV=production
PORT=3000
MONGODB_URI=mongodb://localhost:27017/your-db
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters
```

### Optional but Recommended

```bash
REDIS_HOST=localhost
REDIS_PORT=6379
LOG_LEVEL=info
CORS_ORIGINS=https://yourdomain.com
```

---

## Deployment Methods

### 1. Docker Compose (Recommended for Development)

**Start all services**:
```bash
docker-compose up -d
```

**Services started**:
- MongoDB on port 27017
- Redis on port 6379
- NestJS app on port 3000

**View logs**:
```bash
docker-compose logs -f app
```

**Stop all services**:
```bash
docker-compose down
```

---

### 2. Docker (Production)

**Build image**:
```bash
docker build -t gold-standard-nestjs:1.0.0 .
```

**Run container**:
```bash
docker run -d \
  --name nestjs-app \
  -p 3000:3000 \
  --env-file .env \
  gold-standard-nestjs:1.0.0
```

**Multi-stage build benefits**:
- Smaller image size (~150MB vs ~800MB)
- Security (no build tools in production)
- Faster deployment

---

### 3. Kubernetes

**Create namespace**:
```bash
kubectl create namespace gold-standard
```

**Create ConfigMap**:
```bash
kubectl create configmap app-config \
  --from-env-file=.env \
  -n gold-standard
```

**Create Secret** (for sensitive data):
```bash
kubectl create secret generic app-secrets \
  --from-literal=MONGODB_URI=mongodb://... \
  --from-literal=JWT_SECRET=your-secret \
  -n gold-standard
```

**Apply deployment**:
```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nestjs-app
  namespace: gold-standard
spec:
  replicas: 3
  selector:
    matchLabels:
      app: nestjs-app
  template:
    metadata:
      labels:
        app: nestjs-app
    spec:
      containers:
      - name: app
        image: gold-standard-nestjs:1.0.0
        ports:
        - containerPort: 3000
        envFrom:
        - configMapRef:
            name: app-config
        - secretRef:
            name: app-secrets
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health/ready
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
```

```bash
kubectl apply -f k8s/deployment.yaml
```

**Create service**:
```yaml
# k8s/service.yaml
apiVersion: v1
kind: Service
metadata:
  name: nestjs-service
  namespace: gold-standard
spec:
  selector:
    app: nestjs-app
  ports:
  - port: 80
    targetPort: 3000
  type: LoadBalancer
```

```bash
kubectl apply -f k8s/service.yaml
```

---

### 4. PM2 (Process Manager)

**Install PM2**:
```bash
npm install -g pm2
```

**Build application**:
```bash
npm run build
```

**Start with PM2**:
```bash
pm2 start dist/main.js \
  --name gold-standard-api \
  --instances 4 \
  --max-memory-restart 1G
```

**Save PM2 configuration**:
```bash
pm2 save
pm2 startup
```

**View logs**:
```bash
pm2 logs gold-standard-api
```

**Monitor**:
```bash
pm2 monit
```

---

## Database Setup

### MongoDB

**Using Docker**:
```bash
docker run -d \
  --name mongodb \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=password \
  -v mongodb_data:/data/db \
  mongo:7
```

**Create application database**:
```bash
docker exec -it mongodb mongosh
```

```javascript
use admin
db.auth('admin', 'password')
use your-db-name
db.createUser({
  user: 'app_user',
  pwd: 'app_password',
  roles: [{ role: 'readWrite', db: 'your-db-name' }]
})
```

**Connection string**:
```
mongodb://app_user:app_password@localhost:27017/your-db-name
```

---

### Redis

**Using Docker**:
```bash
docker run -d \
  --name redis \
  -p 6379:6379 \
  -v redis_data:/data \
  redis:7-alpine
```

**With password**:
```bash
docker run -d \
  --name redis \
  -p 6379:6379 \
  redis:7-alpine \
  redis-server --requirepass your-password
```

---

## SSL/TLS Setup

### Using Nginx as Reverse Proxy

**Install Nginx**:
```bash
sudo apt install nginx
```

**Configure Nginx**:
```nginx
# /etc/nginx/sites-available/api.yourdomain.com
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

**Enable site**:
```bash
sudo ln -s /etc/nginx/sites-available/api.yourdomain.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

**Install SSL with Let's Encrypt**:
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d api.yourdomain.com
```

---

## Health Checks

The application provides three health check endpoints:

### Liveness Probe
```bash
curl http://localhost:3000/health
```

Checks:
- Database connection
- Memory usage

### Readiness Probe
```bash
curl http://localhost:3000/health/ready
```

Checks:
- Database connection

### Startup Probe
```bash
curl http://localhost:3000/health/startup
```

---

## Monitoring

### Application Logs

**View logs in Docker**:
```bash
docker logs -f nestjs-app
```

**View logs in PM2**:
```bash
pm2 logs gold-standard-api --lines 100
```

### Log Aggregation

**Using Logstash** (optional):
```yaml
# docker-compose.yml
logstash:
  image: docker.elastic.co/logstash/logstash:8.5.0
  volumes:
    - ./logstash.conf:/usr/share/logstash/pipeline/logstash.conf
```

---

## Performance Tuning

### Node.js Options

```bash
# Increase heap size
node --max-old-space-size=4096 dist/main.js

# Enable experimental features
node --experimental-worker dist/main.js
```

### PM2 Cluster Mode

```bash
pm2 start dist/main.js -i max
```

Automatically spawns one process per CPU core.

---

## Backup Strategy

### MongoDB Backup

**Manual backup**:
```bash
docker exec mongodb mongodump \
  --uri="mongodb://user:pass@localhost:27017/dbname" \
  --out=/backup
```

**Automated daily backup** (cron):
```bash
0 2 * * * docker exec mongodb mongodump --uri="..." --out=/backup/$(date +\%Y\%m\%d)
```

### Redis Backup

Redis automatically creates `dump.rdb` file. Copy to safe location:
```bash
docker cp redis:/data/dump.rdb ./backups/
```

---

## Scaling

### Horizontal Scaling (Multiple Instances)

**With PM2**:
```bash
pm2 start dist/main.js -i 4
```

**With Kubernetes**:
```bash
kubectl scale deployment nestjs-app --replicas=5
```

### Load Balancing

Use Nginx or cloud load balancer:

```nginx
upstream api_backend {
    least_conn;
    server 10.0.1.10:3000;
    server 10.0.1.11:3000;
    server 10.0.1.12:3000;
}

server {
    location / {
        proxy_pass http://api_backend;
    }
}
```

---

## Security Checklist

- [ ] Use HTTPS in production
- [ ] Set strong `JWT_SECRET` (32+ characters)
- [ ] Enable rate limiting
- [ ] Configure CORS properly
- [ ] Use environment variables (never commit secrets)
- [ ] Enable Helmet security headers
- [ ] Keep dependencies updated
- [ ] Use non-root user in Docker
- [ ] Enable MongoDB authentication
- [ ] Set Redis password
- [ ] Restrict database access (firewall)

---

## Troubleshooting

### Application won't start

**Check logs**:
```bash
docker logs nestjs-app
pm2 logs gold-standard-api
```

**Common issues**:
- MongoDB not accessible
- Port already in use
- Missing environment variables

### High memory usage

**Check memory**:
```bash
docker stats nestjs-app
pm2 monit
```

**Solutions**:
- Increase `--max-memory-restart`
- Check for memory leaks
- Optimize database queries

### Slow response times

**Check**:
- Database query performance
- Redis connection
- Network latency
- CPU usage

**Solutions**:
- Add database indexes
- Enable caching
- Scale horizontally

---

## Rolling Updates

### Zero-downtime deployment

**With PM2**:
```bash
pm2 reload gold-standard-api
```

**With Kubernetes**:
```bash
kubectl set image deployment/nestjs-app \
  app=gold-standard-nestjs:1.0.1 \
  --record
```

---

## Rollback

### PM2
```bash
# Revert to previous version
pm2 stop gold-standard-api
# Deploy old version
pm2 start dist/main.js
```

### Kubernetes
```bash
kubectl rollout undo deployment/nestjs-app
```

---

## CI/CD Pipeline Example

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Build Docker image
        run: docker build -t gold-standard-nestjs:${{ github.sha }} .
      
      - name: Push to registry
        run: |
          docker tag gold-standard-nestjs:${{ github.sha }} registry.example.com/gold-standard-nestjs:latest
          docker push registry.example.com/gold-standard-nestjs:latest
      
      - name: Deploy to Kubernetes
        run: kubectl set image deployment/nestjs-app app=registry.example.com/gold-standard-nestjs:latest
```

---

## Production Checklist

- [ ] Environment variables configured
- [ ] Database backed up
- [ ] SSL certificate installed
- [ ] Monitoring configured
- [ ] Health checks working
- [ ] Rate limiting enabled
- [ ] CORS configured correctly
- [ ] Logs aggregated
- [ ] Backups automated
- [ ] Scaling strategy defined
