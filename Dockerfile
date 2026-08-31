FROM node:18-alpine
WORKDIR /app
COPY package.json ./
COPY server.js ./
COPY make_icons.py ./
COPY public ./public
EXPOSE 3000
ENV PORT=3000
CMD ["node", "server.js"]
