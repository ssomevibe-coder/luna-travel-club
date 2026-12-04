import React from 'react';
import { Link } from 'react-router-dom';

const rooms = [
  ['lounge', '会客厅'],
  ['galley', '厨房'],
  ['dining', '餐厅'],
  ['bridge', '驾驶室'],
  ['recreation', '娱乐室'],
  ['suite', '卫星舱房'],
];

export default function ShipGallery() {
  return <section className="ship-gallery" id="ship-environment" aria-labelledby="ship-gallery-heading">
    <div className="ship-gallery-heading">
      <h2 id="ship-gallery-heading">太空飞船环境</h2>
      <Link className="text-link" to="/entry/ship">查看环境介绍 <span aria-hidden="true">↗</span></Link>
    </div>
    <div className="room-grid">
      {rooms.map(([file, name]) => <figure className="room-photo" key={file}>
        <img src={import.meta.env.BASE_URL + 'images/ship/' + file + '.webp'}
          alt={'露娜号' + name + '内景'} width="900" height="600" loading="lazy" decoding="async"/>
        <figcaption>{name}</figcaption>
      </figure>)}
    </div>
  </section>;
}
