import { useState } from 'react';
import { api } from './api';

export default function PostCard({ post, user, onChange, onExpired }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const liked = post.likes.includes(user);

  const handle = (e) => (e.status === 401 ? onExpired() : setError(e.message));

  // Optimistic update: the UI changes first, then syncs with the server
  const like = async () => {
    setBusy(true); setError('');
    onChange({ ...post, likes: liked ? post.likes.filter((u) => u !== user) : [...post.likes, user] });
    try { onChange(await api(`/posts/${post._id}/like`, {})); }
    catch (e) { onChange(post); handle(e); }
    setBusy(false);
  };

  const comment = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true); setError('');
    try { onChange(await api(`/posts/${post._id}/comments`, { text })); setText(''); }
    catch (err) { handle(err); }
    setBusy(false);
  };

  return (
    <article className="card">
      <div className="author">
        <span className="avatar">{post.username[0].toUpperCase()}</span>
        <div><strong>{post.username}</strong><small>{new Date(post.createdAt).toLocaleString()}</small></div>
      </div>
      {post.text && <p className="body">{post.text}</p>}
      {post.image && <img src={post.image} alt={`Posted by ${post.username}`} />}
      <div className="actions">
        <button className={liked ? 'liked' : ''} onClick={like} disabled={busy} aria-pressed={liked}>
          {liked ? '♥' : '♡'} {post.likes.length} Likes
        </button>
        <button onClick={() => setOpen(!open)} aria-expanded={open}>💬 {post.comments.length} Comments</button>
      </div>
      {post.likes.length > 0 && <small>Liked by {post.likes.join(', ')}</small>}
      {error && <p className="error">{error}</p>}
      {open && (
        <div className="comments">
          {post.comments.map((c) => <p key={c._id}><strong>{c.username}</strong> {c.text}</p>)}
          <form className="row" onSubmit={comment}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a comment" maxLength="300" />
            <button className="primary" disabled={busy || !text.trim()}>Send</button>
          </form>
        </div>
      )}
    </article>
  );
}
