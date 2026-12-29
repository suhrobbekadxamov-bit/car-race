# Зимняя дорога — открытый мир на React Three Fiber

## Запуск
Нужен Node.js 20.19+ или 22.12+.

    npm install
    npm run dev        # откройте адрес, который покажет терминал
    npm run build      # продакшен-сборка в dist/

## Установка зависимостей с нуля

    npm create vite@latest winter-road -- --template react
    cd winter-road
    npm install three@~0.186.0 @react-three/fiber @react-three/drei @react-three/postprocessing postprocessing
    npm install -D tailwindcss @tailwindcss/vite

`three` закреплён на 0.186: пакет postprocessing пока не поддерживает 0.188.

## Управление
W A S D / стрелки — газ, тормоз, руль; Пробел — ручной тормоз; C — камера; T — время суток;
M — motion blur; R — вернуться на дорогу; H — подсказка; мышь — осмотреться; колесо — зум.
На телефоне появляются экранные кнопки.

## Структура
    src/
      App.jsx, main.jsx, index.css, store.js   состояние и ввод
      components/
        Scene.jsx         Canvas и сборка сцены
        Environment.jsx   небо, HDRI, солнце, туман, облака, луна и звёзды
        Road.jsx          дорога по CatmullRomCurve3, снежные валы, вешки
        Terrain.jsx       рельеф и горы
        Trees.jsx         ели, голые деревья, камни (InstancedMesh)
        Car.jsx           модель, физика, фары
        CameraRig.jsx     три режима камеры
        Birds.jsx         стаи птиц
        Particles.jsx     снегопад, пыль из-под колёс, следы
        Effects.jsx       motion blur, bloom, tone mapping
        HUD.jsx           спидометр, мини-карта, кнопки
      effects/MotionBlur.js
      utils/              noise.js, textures.js (normal maps), sss.js, world.js

## Что реализовано приближённо
- **Физика** — своя, на useFrame (без Rapier): предсказуемее и легче. Столкновения — с деревьями и камнями.
- **HDRI** — генерируется в коде (float-карта с яркостями выше 1), это не фотография. Свой файл .hdr можно
  подключить в Environment.jsx через HDRLoader из three.
- **Subsurface scattering** — шейдерное приближение (wrap-свет и просвечивание) для снега и хвои.
- **Motion blur** — по движению камеры (репроекция по глубине); машина замаскирована и остаётся чёткой.
