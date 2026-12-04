import React, { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { records } from './catalog';

const EditContext = createContext(null);
const defaults = {
  tagline: false, signature: false, redacted: false, reviewOptimized: false,
  searchNotice: false, loginNotice: false, cabinLineDeleted: false,
  ...Object.fromEntries(records.filter(entry => entry.anomaly && !entry.forumTopic).map(entry => ['record.' + entry.id, false])),
};
export const repairFields = Object.keys(defaults);
export const susanPositiveReview = '为了看地月合一订了靠窗的舱房。两道光慢慢叠在一起的时候，我连相机都忘了拿。谢谢乘务员提醒我抬头，这趟来得值！';
const storageKey = 'moon-player-edits-v3';
function readEdits() {
  try {
    let saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved) {
      saved = JSON.parse(localStorage.getItem('moon-player-edits-v2')) || {
        tagline: JSON.parse(localStorage.getItem('moon-player-edits-v1') || '{}')?.tagline,
      };
      // The old choices were made against different wording on these pages.
      for (const id of ['lin', 'zhe', 'orange', 'cabins']) delete saved['record.' + id];
    }
    return Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, typeof saved[key] === 'boolean' ? saved[key] : value]));
  } catch { return defaults; }
}

export function EditProvider({ canEdit, children }) {
  const notice = useRef(null);
  const memoryOnly = useRef(false);
  const location = useLocation();
  useEffect(() => { notice.current?.close(); }, [location.key, canEdit]);

  function requestEdit() {
    if (!canEdit && !notice.current?.open) notice.current?.showModal();
    return canEdit;
  }
  const [edits, setEdits] = useState(readEdits);
  useEffect(() => {
    function sync(event) {
      if (event.storageArea === localStorage && (event.key === storageKey || event.key === null)) {
        setEdits(readEdits());
        memoryOnly.current = false;
      }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  function update(key, value) {
    if (!requestEdit()) return;
    const latest = memoryOnly.current ? edits : readEdits();
    const next = { ...latest, [key]: value };
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      memoryOnly.current = false;
    } catch {
      memoryOnly.current = true;
    }
    setEdits(next);
  }
  return <EditContext.Provider value={{ edits, update, requestEdit, canEdit }}>
    {children}
    <dialog ref={notice} className="edit-login-dialog" aria-labelledby="edit-login-message">
      <p id="edit-login-message">仅管理员有权限操作，请先登录！</p>
      <div className="actions">
        <Link className="button light" to="/login" state={{ from: location.pathname + location.search }}
          onClick={() => notice.current.close()}>前往登录</Link>
        <button type="button" className="button" onClick={() => notice.current.close()}>关闭</button>
      </div>
    </dialog>
  </EditContext.Provider>;
}
export function useEdits() { return useContext(EditContext); }
export function RecordText({ entry, text }) {
  const anomaly = entry.anomaly;
  if (text.includes('**')) {
    return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part
    );
  }
  if (!anomaly || !text.includes(anomaly.original)) return text;
  const start = text.indexOf(anomaly.original);
  return <>{text.slice(0, start)}<EditableText field={'record.' + entry.id}
    original={anomaly.original} replacement={anomaly.replacement}
    label={'修改“' + anomaly.original + '”'}/>{text.slice(start + anomaly.original.length)}</>;
}
export function DamagedCabinLine({ text }) {
  const { edits, update, requestEdit } = useEdits();
  const [open, setOpen] = useState(false);
  const id = useId();
  if (edits.cabinLineDeleted) return null;
  return <div className="damaged-line">
    <span className="damaged-blocks" aria-label="无法解析的文字">{text}</span>
    <button type="button" className="damaged-query" aria-expanded={open} aria-controls={id}
      onClick={() => { if (requestEdit()) setOpen(!open); }}>（*此处有一行无法解析的文字，是否删除？）</button>
    {open && <div id={id} className="damage-options" role="group" aria-label="处理无法解析的文字">
      <button type="button" onClick={() => update('cabinLineDeleted', true)}>删除</button>
      <button type="button" onClick={() => setOpen(false)}>保留</button>
    </div>}
  </div>;
}
export function EditableText({ field, original, replacement, label }) {
  const { edits, update, requestEdit } = useEdits();
  const [open, setOpen] = useState(false);
  const id = useId();
  return <span className={`editable ${edits[field] ? 'corrected' : ''}`} onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }}>
    <button className="edit-trigger" aria-label={label} aria-expanded={open} aria-controls={id} onClick={() => { if (requestEdit()) setOpen(!open); }}>{edits[field] ? replacement : original}<sup>{edits[field] ? '✓' : '?'}</sup></button>
    {open && <span id={id} className="edit-menu" role="group" aria-label="修改选项"><button onClick={() => { update(field, true); setOpen(false); }}>{replacement}</button><button onClick={() => setOpen(false)}>保持现状</button>{edits[field] && <button onClick={() => { update(field, false); setOpen(false); }}>恢复“{original}”</button>}</span>}
  </span>;
}
export function SusanDetails() {
  const { edits, update, requestEdit } = useEdits();
  const [open, setOpen] = useState(false);
  return <><dl>
    <div><dt>个性签名</dt><dd>我再也不要回<EditableText field="signature" original="月球" replacement="地球" label="修改个性签名中的月球"/>了</dd></div>
    <div><dt>年龄</dt><dd>30岁</dd></div><div><dt>宠物猫</dt><dd>死亡</dd></div>
    {edits.redacted ? <div className="redacted-row"><dt><span className="redacted" aria-label="字段已隐去">████</span></dt><dd><span className="redacted" aria-label="内容已隐去">██████</span></dd></div> : <div className="anomaly-row"><dt>异化程度</dt><dd><span className="editable"><button className="edit-trigger" aria-label="查看异化程度信息" aria-expanded={open} onClick={() => { if (requestEdit()) setOpen(!open); }}>88%<sup>?</sup></button>{open && <span className="edit-menu redact-menu" role="group" aria-label="系统提示"><span>该数据未知来源，请删除</span><button onClick={() => { update('redacted', true); setOpen(false); }}>删除</button><button onClick={() => setOpen(false)}>保持现状</button></span>}</span></dd></div>}
  </dl><p>我在前台见过一份监视报告。里面有一张我家厨房的照片，是从窗户外面拍的。</p></>;
}
export function Reviews() {
  const { edits, update, requestEdit } = useEdits();
  const [choosing, setChoosing] = useState(false);
  const reviewButton = useRef(null);
  const menuId = useId();

  function closeChoices() {
    setChoosing(false);
    reviewButton.current?.focus();
  }

  function chooseReview(optimized) {
    update('reviewOptimized', optimized);
    closeChoices();
  }
  const reviews = [
    ['林小满', '第一次离地球这么远，看到地球从月面升起来的那一刻真的值了！低重力体验特别好玩，一跳能蹦好高，拍了好多照片，推荐！'],
    ['旅行中的阿哲', '行程安排得很省心，接驳和入住都有人带。月面漫步是这趟最喜欢的项目，脚下的每一步都像慢动作，有机会还想再来一次。'],
    ['橙子汽水', '本来担心太空餐不好吃，结果比想象中好很多！房间能看到月面，晚上和朋友一起看星星，安静又浪漫，五星好评～'],
    ['苏珊', '我被抓住了！！有人能来救我吗？我想回地球！求求你们让我回去！！'],
  ];
  return <section className="reviews" id="reviews">
    <div className="eyebrow">旅行者的声音</div>
    <div className="reviews-heading"><h2>用户好评</h2><Link to="/entry/club">查看更多 <span aria-hidden="true">↗</span></Link></div>
    <div className="review-grid">{reviews.map(([name, text]) => {
      const isSusan = name === '苏珊';
      const highlighted = isSusan && !edits.reviewOptimized;
      return <article key={name} className={'review-card' + (isSusan ? ' review-interactive' : '') + (highlighted ? ' review-alert' : '')}
        onKeyDown={event => { if (isSusan && choosing && event.key === 'Escape') closeChoices(); }}>
        <div className="review-top">
          <span>{name}</span><span className="review-stars" aria-label="五星评价">★★★★★</span>
        </div>
        <span className="small-label">月球旅行 · 游客评价</span>
        {isSusan ? <>
          <p className="review-editable">
            <button type="button" ref={reviewButton} aria-label="编辑苏珊的游客评价"
              aria-expanded={choosing} aria-controls={choosing ? menuId : undefined} aria-describedby={menuId + '-body'}
              onClick={() => { if (requestEdit()) setChoosing(!choosing); }}>
              <span id={menuId + '-body'}>{edits.reviewOptimized ? susanPositiveReview : text}</span>
              <span aria-hidden="true" className="review-mark">{edits.reviewOptimized ? '✓' : '?'}</span>
            </button>
          </p>
          {choosing && <div className="review-choices" id={menuId} role="group" aria-label="处理苏珊的评价">
            <button type="button" onClick={() => chooseReview(false)}>保留</button>
            <button type="button" onClick={() => chooseReview(true)}>优化</button>
          </div>}
        </> : <p>{text}</p>}
      </article>;
    })}</div>
  </section>;
}

