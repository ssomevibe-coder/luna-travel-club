import React from 'react';

export default function Moon() {
  return <svg className="moon" viewBox="0 0 800 800" aria-hidden="true"><defs>
    <radialGradient id="surface" cx="28%" cy="28%" r="76%"><stop stopColor="#e5e5df"/><stop offset=".47" stopColor="#9c9e9d"/><stop offset=".78" stopColor="#3f4549"/><stop offset="1" stopColor="#080b0e"/></radialGradient>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="5" seed="19"/><feColorMatrix type="saturate" values="0"/><feBlend in="SourceGraphic" mode="multiply"/></filter>
    <radialGradient id="crater"><stop stopColor="#171c21" stopOpacity=".64"/><stop offset=".72" stopColor="#343a3d" stopOpacity=".36"/><stop offset=".85" stopColor="#e1e1db" stopOpacity=".34"/><stop offset="1" stopColor="#7b8082" stopOpacity="0"/></radialGradient>
    <clipPath id="disc"><circle cx="400" cy="400" r="351"/></clipPath>
    <linearGradient id="shade"><stop stopColor="#030507" stopOpacity="0"/><stop offset=".55" stopColor="#030507" stopOpacity=".1"/><stop offset="1" stopColor="#030507" stopOpacity=".96"/></linearGradient>
  </defs><g clipPath="url(#disc)"><circle cx="400" cy="400" r="351" fill="url(#surface)" filter="url(#grain)"/>{Array.from({length: 95}, (_, i) => <ellipse key={i} cx={80 + ((i * 137) % 650)} cy={70 + ((i * 193) % 650)} rx={9 + (i * 17) % 47} ry={7 + (i * 13) % 35} fill="url(#crater)" opacity={.25 + (i % 5) / 10}/>)}<circle cx="400" cy="400" r="351" fill="url(#shade)"/></g></svg>;
}

