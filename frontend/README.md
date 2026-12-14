# Finora frontend

The Finora frontend is a React application built with Vite. For PostgreSQL configuration and full-stack setup, see the [repository README](../README.md).

## Run locally

From this directory:

```powershell
npm ci
npm run dev
```

The Vite development server proxies API requests to the backend at `http://127.0.0.1:8000`.

## Checks

```powershell
npm test
npm run lint
npm run build
```
