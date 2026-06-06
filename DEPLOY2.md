# Deploy no Digital Ocean (Droplet já criado)

## 1. Conectar ao Droplet

```
ssh root@\<IP\_DO\_DROPLET\>
```

## 2. Configurar o Servidor

```
\# Atualizar e instalar dependências  
apt update && apt upgrade -y  
apt install -y curl git nginx  
  
\# Instalar Node.js 20.x  
curl -fsSL https://deb.nodesource.com/setup\_20.x | bash -  
apt install -y nodejs  
  
\# Instalar PM2  
npm install -g pm2
```

## 3. Criar Usuário de Deploy

```
adduser deploy  
usermod -aG sudo deploy  
  
\# Gerar chave SSH para o usuário deploy  
su - deploy  
ssh-keygen -t ed25519 -C "deploy@trama"  
cat ~/.ssh/id\_ed25519.pub
```

Adicionar a chave pública no GitHub: **Settings → SSH and GPG keys → New SSH key**

## 4. Preparar Diretório do Projeto

```
su - deploy  
cd ~  
mkdir trama-app  
cd trama-app  
git init  
git remote add origin git@github.com:hdmabuse/trama-app.git
```

## 5. Configurar Variáveis de Ambiente

```
cd ~/trama-app  
nano .env
```

Adicione:

```
DATABASE\_URL=postgresql://...  
NEXTAUTH\_SECRET=...  
NEXTAUTH\_URL=http://seu-dominio.com
```

## 6. Configurar GitHub Actions

No repositório GitHub: **Settings → Secrets and variables → Actions**

Adicionar secrets:

- `SSH\_HOST`: IP do droplet

- `SSH\_USERNAME`: deploy

- `SSH\_KEY`: conteúdo do arquivo ~/.ssh/id\_ed25519 do usuário deploy

Criar `.github/workflows/deploy.yml`:

```
name: Deploy to Production  
  
on:  
  push:  
    branches: \[main\]  
  
jobs:  
  deploy:  
    runs-on: ubuntu-latest  
    steps:  
      - name: Deploy via SSH  
        uses: appleboy/ssh-action@master  
        with:  
          host: $\{\{ secrets.SSH\_HOST \}\}  
          username: $\{\{ secrets.SSH\_USERNAME \}\}  
          key: $\{\{ secrets.SSH\_KEY \}\}  
          script: |  
            cd ~/trama-app  
            git fetch origin  
            git reset --hard origin/main  
            npm install  
            npm run build  
            pm2 restart trama || pm2 start npm --name trama -- run dev -- -p 3000
```

## 7. Configurar Nginx

```
nano /etc/nginx/sites-available/trama

server \{  
    listen 80;  
    server\_name seu-dominio.com;  
  
    location / \{  
        proxy\_pass http://localhost:3000;  
        proxy\_http\_version 1.1;  
        proxy\_set\_header Upgrade $http\_upgrade;  
        proxy\_set\_header Connection 'upgrade';  
        proxy\_set\_header Host $host;  
        proxy\_cache\_bypass $http\_upgrade;  
    \}  
\}

ln -s /etc/nginx/sites-available/trama /etc/nginx/sites-enabled/  
nginx -t  
systemctl restart nginx
```

## 8. Configurar Domínio (opcional)

No Digital Ocean: **Networking → Domains** Adicionar domínio e criar registro A apontando para o IP do droplet.

## 9. Comandos Úteis

```
pm2 status      \# Ver status  
pm2 logs        \# Ver logs  
pm2 restart trama
```

## 10. Primeiro Deploy

```
\# No servidor, fazer o primeiro pull manualmente  
su - deploy  
cd ~/trama-app  
git pull origin main  
npm install  
npm run build  
pm2 start npm --name trama -- run dev -- -p 3000
```

Depois é só fazer push para main que o GitHub Actions会自动 deploy.

