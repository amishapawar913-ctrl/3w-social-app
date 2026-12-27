import { useState } from 'react';
import { api } from './api';

const ago = (date) => {
  const s = (Date.now() - new Date(date)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
};

// Inline editor shared by posts and comments
function Editor({ initial, max, onSave, onCancel }) {
  const [value, setValue] = useState(initial);
  return (
    <form className="row" onSubmit={(e) => { e.preventDefault(); onSave(value); }}>
      <input autoFocus value={value} maxLength={max} onChange={(e) => setValue(e.target.value)} aria-label="Edit text" />
      <button className="link">Save</button>
      <button type="button" className="link muted" onClick={onCancel}>Cancel</button>
    </form>
  );
}

export default function PostCard({ post, user, onChange, onRemove, onExpired }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(''); // 'post' or a comment id
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [burst, setBurst] = useState(false);
  const liked = post.likes.includes(user);
  const mine = post.username === user;
  const url = `/posts/${post._id}`;

  // Runs a request and shows any error on this card
  const run = async (task) => {
    setBusy(true); setError('');
    try { await task(); }
    catch (e) { e.status === 401 ? onExpired() : setError(e.message); }
    setBusy(false);
  };
  const send = (path, body, method) => run(async () => {
    onChange(await api(path, body, method));
    setEditing('');
  });

  // Optimistic like: update the UI first, undo if the request fails
  const like = () => run(async () => {
    onChange({ ...post, likes: liked ? post.likes.filter((u) => u !== user) : [...post.likes, user] });
    try { onChange(await api(`${url}/like`, {})); }
    catch (e) { onChange(post); throw e; }
  });

  const doubleTap = () => {
    setBurst(true);
    setTimeout(() => setBurst(false), 700);
    if (!liked && !busy) like();
  };
  const removePost = () => window.confirm('Delete this post?') &&
    run(async () => { await api(url, null, 'DELETE'); onRemove(post._id); });
  const addComment = (e) => {
    e.preventDefault();
    if (text.trim()) run(async () => { onChange(await api(`${url}/comments`, { text })); setText(''); setOpen(true); });
  };
  const shown = open ? post.comments : post.comments.slice(-2);

  return (
    <article className="card post">
      <div className="author">
        <span className="avatar">{post.username[0].toUpperCase()}</span>
        <strong>{post.username}</strong>
        <small>{ago(post.createdAt)}{post.edited && ', edited'}</small>
        {mine && <span className="owner">
          <button className="link muted" onClick={() => setEditing('post')}>Edit</button>
          <button className="link danger" onClick={removePost} disabled={busy}>Delete</button>
        </span>}
      </div>

      {post.image && (
        <div className="photo" onDoubleClick={doubleTap}>
          <img src={post.image} alt={`Posted by ${post.username}`} />
          {burst && <span className="burst">♥</span>}
        </div>
      )}
      {editing === 'post'
        ? <Editor initial={post.text} max={1000} onSave={(v) => send(url, { text: v }, 'PATCH')} onCancel={() => setEditing('')} />
        : post.text && <p className={post.image ? 'body' : 'body big'}>{post.text}</p>}

      <div className="actions">
        <button className={liked ? 'icon liked' : 'icon'} onClick={like} disabled={busy} aria-pressed={liked} aria-label="Like">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 16 2.5 12 2.5 8.5a5 5 0 0 1 9.500-2 5 5 0 0 1 9.500 2C21.500 12 19 16 12 21z" /></svg>
        </button>
        <button className="icon" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Comments"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.500a8.500 8.500 0 0 1-12.500 7.500L3 21l2-5.500A8.500 8.500 0 1 1 21 11.500z" /></svg></button>
      </div>
      <strong>{post.likes.length} likes</strong>
      {post.likes.length > 0 && <small>Liked by {post.likes.join(', ')}</small>}
      {post.comments.length > 2 && (
        <button className="link muted flush" onClick={() => setOpen(!open)}>
          {open ? 'Show fewer comments' : `View all ${post.comments.length} comments`}
        </button>
      )}

      {shown.map((c) => editing === c._id
        ? <Editor key={c._id} initial={c.text} max={300} onSave={(v) => send(`${url}/comments/${c._id}`, { text: v }, 'PATCH')} onCancel={() => setEditing('')} />
        : (
          <div className="comment" key={c._id}>
            <p><strong>{c.username}</strong> {c.text}{c.edited && <span className="muted"> (edited)</span>}</p>
            {c.username === user && <button className="link muted" onClick={() => setEditing(c._id)}>Edit</button>}
            {(c.username === user || mine) && (
              <button className="link danger" onClick={() => window.confirm('Delete this comment?') && send(`${url}/comments/${c._id}`, null, 'DELETE')}>Delete</button>
            )}
          </div>
        ))}
      {error && <p className="error">{error}</p>}

      <form className="row add" onSubmit={addComment}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment…" maxLength="300" />
        <button className="link" disabled={busy || !text.trim()}>Post</button>
      </form>
    </article>
  );
}
