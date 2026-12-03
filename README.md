# RomEx QMS — Quality Management System

Sistema de Gestión de Calidad para el laboratorio de **Exportadora RomEx S.A.**

## Stack

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS 3
- Lucide React
- Datos en `localStorage` del navegador (sin backend obligatorio)

## Módulos

1. **Microbiología** — Enterobacterias, Ambientes, SS.HH., Plagas, Almacenes, Monitoreo
2. **Gestión de Guías** — PDF por año/mes
3. **Qualy AI** — asistente (local o Azure OpenAI)
4. **Físico Químico** — hub con 10 módulos (hojas Excel RRF + Registro de Prensas)

---

## Clonar e instalar en otra PC (paso a paso)

### 1. Requisitos

- [Node.js 20 LTS o superior](https://nodejs.org/) (incluye `npm`)
- Git
- Navegador Chrome / Edge / Firefox actualizado

Comprueba versiones:

```bash
node -v
npm -v
git --version
```

### 2. Clonar el repositorio

```bash
git clone https://github.com/ramosyatacorf-debug/romex-qms.git
cd romex-qms
```

### 3. Instalar dependencias

```bash
npm install
```

### 4. Arrancar en desarrollo

```bash
npm run dev
```

Abre en el navegador: **http://localhost:3000**

Login demo (sin backend): usa la pantalla de login del proyecto.

### 5. (Opcional) Build de producción local

```bash
npm run build
npm start
```

### 6. Datos de Físico Químico (Excel 2026)

1. Entra a **Dashboard → Físico Químico**
2. Pulsa **Cargar Excel 2026** (o **Completar vacíos**)
3. Los JSON de muestra están en `public/data/fq/`

Los datos se guardan solo en el **localStorage de ese navegador** en esa PC.

### 7. Qualy AI con Azure (opcional)

Crea un archivo `.env.local` en la raíz:

```env
AZURE_OPENAI_ENDPOINT=https://TU-RECURSO.openai.azure.com
AZURE_OPENAI_API_KEY=tu_clave
AZURE_OPENAI_DEPLOYMENT=nombre_del_deployment
```

Sin esas variables, Qualy usa el cerebro local.

### 8. Actualizar el código más adelante

```bash
cd romex-qms
git pull origin main
npm install
npm run dev
```

---

## Si algo falla

| Problema | Qué hacer |
|----------|-----------|
| `npm install` falla | Borra `node_modules` y `package-lock.json`, vuelve a `npm install` |
| Puerto 3000 ocupado | `npx next dev -p 3001` |
| Pantalla en blanco | Abre DevTools (F12) → Console y copia el error |
| Módulo FQ lento | No cargues miles de filas de una vez; usa “Mostrar todos” solo si hace falta |
| Datos “desaparecieron” | Están en localStorage de **ese** navegador; otro PC o modo incógnito empieza vacío |

---

## Estructura útil

```
src/app/dashboard/                 → pantallas
src/app/dashboard/fisico-quimico/  → hub + módulos
src/lib/safe-storage.ts            → localStorage seguro
src/lib/fq-modules.ts              → catálogo FQ
public/data/fq/                    → seeds Excel 2026
```

---

Exportadora RomEx S.A. — Quality Management System
