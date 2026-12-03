# Tablebook · React

Կայքի բոլոր էջերը՝ React 19 + React Router + Vite։

- `npm run dev` — մշակման սերվեր՝ http://localhost:5173 (`/api` հարցումները գնում են http://localhost:3000)
- `npm run build` — հավաքում է էջերը `dist/`-ում, որը բացում է Express սերվերը (`npm start` գլխավոր թղթապանակից)
- `npm run lint` — ESLint

Ստուգումները, մարզերը և միջոցառումների տեսակները վերցվում են `../shared/`-ից (`@shared/...`),
որ սերվերն ու էջերը օգտագործեն նույն կանոններն ու տեքստերը։
