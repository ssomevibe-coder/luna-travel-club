import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RecordText, SusanDetails, susanPositiveReview, useEdits } from './edits';
import './passenger.css';

const passengers = {
  lin: {
    name: '林小满',
    avatar: '林',
    itinerary: '地出观景线',
    reviewTitle: '照片装不下那一整颗地球',
    review: '观景窗前有一道细白线，领队说看到蓝色露出来就可以按快门。我只顾着看，连拍十几张全糊了。倒是低重力体验时蹦起来的那张特别好笑，已经换成手机壁纸啦！',
  },
  zhe: {
    name: '旅行中的阿哲',
    avatar: '哲',
    itinerary: '月面漫步线',
    reviewTitle: '有人帮忙看表，终于能慢慢走了',
    review: '接驳时间对得很准，行李到了房门口才要自己提。月面散步比想象中累，每一步先落脚尖再踩实。走到最后大家都学会了，还排成一队给彼此录像。值回票价。',
  },
  orange: {
    name: '橙子汽水',
    avatar: '橙',
    itinerary: '月畔餐叙线',
    reviewTitle: '热橙汁旁边是一整颗地球',
    review: '本来以为飞船上只能吃袋装饭，结果餐厅端上来的是热汤。杯底能吸住桌面，杯里的橙汁却在我眼前晃成了一个圆球。朋友忙着找相机，谁也没舍得先喝。',
  },
  susan: {
    name: '苏珊',
    avatar: '苏',
    itinerary: '卫星舱房观景线',
    reviewTitle: '求求你们让我回去',
  },
};

const replies = {
  window: {
    question: '你能看见窗外吗？',
    answer: '能。月亮在左边，地球在右边。窗户上贴的照片也是这个角度，可照片里窗框上那道划痕，现在也在我面前。',
    next: ['cabin', 'sound'],
  },
  ticket: {
    question: '你的返程是哪天？',
    answer: '我记得是昨天。客服替我办了延期，可我从没同意过。售后记录上写着“乘客主动续住”。',
    next: ['receipt', 'sound'],
  },
  cabin: {
    question: '房门上有名字吗？',
    answer: '门内只有一块“卫星舱房”的搪瓷牌，反面刻着我的姓。上面还叠着别人的姓，刮得很深。',
    next: ['receipt'],
  },
  receipt: {
    question: '那张延期回执还在吗？',
    answer: '在。我把它折好塞进了舷窗的缝里。如果有人住进来，别让他撕掉。上面还印着原定返程的日期。',
    next: [],
  },
  sound: {
    question: '能听到其他乘客说话吗？',
    answer: '隔壁在敲三下。我回了三下，整排舱房都跟着响了。有人到走廊了，我要关掉屏幕。',
    next: [],
  },
};
const openingChoices = ['window', 'ticket'];
const chatKey = 'luna-susan-correspondence-v1';

function availableReplies(history) {
  return history.length ? replies[history[history.length - 1]].next : openingChoices;
}

function readConversation() {
  try {
    const stored = JSON.parse(localStorage.getItem(chatKey));
    if (!Array.isArray(stored)) return [];
    const history = [];
    for (const id of stored) {
      if (!availableReplies(history).includes(id)) break;
      history.push(id);
    }
    return history;
  } catch {
    return [];
  }
}

function DirectMessages() {
  const [history, setHistory] = useState(readConversation);
  const choices = availableReplies(history);
  function send(id) {
    if (!choices.includes(id)) return;
    const next = [...history, id];
    setHistory(next);
    try { localStorage.setItem(chatKey, JSON.stringify(next)); } catch { /* Storage is optional. */ }
  }
  return (
    <section className="passenger-inbox" aria-label="苏珊的私信">
      <h2>与苏珊的私信</h2>
      <div className="passenger-messages" role="log" aria-live="polite" aria-relevant="additions">
        <p><span>苏珊</span>你是地面的人吗？我发给家里的消息一直只有一个灰色的小点。这一条你能看到吗？</p>
        {history.map(id => (
          <React.Fragment key={id}>
            <p className="outgoing"><span>我</span>{replies[id].question}</p>
            <p><span>苏珊</span>{replies[id].answer}</p>
          </React.Fragment>
        ))}
      </div>
      {choices.length > 0 ? (
        <div className="passenger-replies" aria-label="回复苏珊">
          {choices.map(id => <button type="button" key={id} onClick={() => send(id)}>{replies[id].question}</button>)}
        </div>
      ) : <p className="passenger-offline" role="status">连接中断 · 聊天记录已保留</p>}
    </section>
  );
}

// Key the local navigation to this passenger when moving between profile routes.
export function Passenger({ entry }) {
  return <MemberProfile key={entry.id} entry={entry}/>;
}

const unsavedNames = new Map();

function readName(key) {
  if (unsavedNames.has(key)) return unsavedNames.get(key);
  try { return localStorage.getItem(key) ?? ''; }
  catch { return ''; }
}

function PassengerRealName({ passengerId }) {
  const { canEdit, requestEdit } = useEdits();
  const key = 'luna-passenger-name-v1:' + passengerId;
  const [name, setName] = useState(() => readName(key));

  useEffect(() => {
    function sync(event) {
      if (event.storageArea !== localStorage || (event.key !== key && event.key !== null)) return;
      unsavedNames.delete(key);
      setName(readName(key));
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [key]);

  function change(event) {
    if (!requestEdit()) return;
    const value = event.target.value;
    setName(value);
    try {
      localStorage.setItem(key, value);
      unsavedNames.delete(key);
    } catch {
      unsavedNames.set(key, value);
    }
  }

  return <label className="passenger-real-name">
    <span>已实名认证：</span>
    {canEdit
      ? <input type="text" autoComplete="off" value={name} onChange={change}/>
      : <button type="button" onClick={requestEdit}>{name}</button>}
  </label>;
}

function MemberProfile({ entry }) {
  const [section, setSection] = useState('个人简介');
  const { edits } = useEdits();
  const member = passengers[entry.id];
  const isSusan = entry.id === 'susan';
  const optimized = isSusan && edits.reviewOptimized;
  const sections = isSusan ? ['个人简介', '内容测评', '私信聊天'] : ['个人简介', '内容测评'];
  return (
    <div className="passenger-page">
      <nav className="passenger-sections" aria-label="个人主页栏目">
        {sections.map(label => (
          <button type="button" key={label} aria-pressed={section === label} onClick={() => setSection(label)}>
            {label}
          </button>
        ))}
      </nav>
      {section === '个人简介' && (
        <article className="panel profile">
          <div className="profile-heading">
            <span className="avatar" aria-hidden="true">{member.avatar}</span>
            <div>
              <h2>{member.name}</h2>
              <span className="small-label">{isSusan ? '个人主页' : member.itinerary}</span>
              <PassengerRealName passengerId={entry.id}/>
            </div>
          </div>
          {isSusan ? <SusanDetails/> : <>
            <p>{entry.summary}</p>
            {entry.body.map(text => <p key={text}><RecordText entry={entry} text={text}/></p>)}
          </>}
        </article>
      )}
      {section === '内容测评' && (
        <article className="panel passenger-review">
          <div className="review-top"><span>{member.itinerary}</span><span className="review-stars" aria-label="五星评价">★★★★★</span></div>
          <h2>{optimized ? '窗边的地月合一' : member.reviewTitle}</h2>
          <p>{isSusan ? (optimized ? susanPositiveReview : entry.body[0]) : member.review}</p>
        </article>
      )}
      {section === '私信聊天' && <DirectMessages/>}
    </div>
  );
}

export function FanClub({ entry }) {
  return (
    <section className="fan-club">
      <p>{entry.summary}</p>
      {entry.body.map(text => <p key={text}><RecordText entry={entry} text={text}/></p>)}
      <h2>487期乘客主页</h2>
      <ul>{Object.entries(passengers).map(([id, member]) => (
        <li key={id}>
          <Link to={`/entry/${id}`}><strong>{member.name}</strong><span>{member.itinerary}</span><b aria-hidden="true">↗</b></Link>
        </li>
      ))}</ul>
    </section>
  );
}
