import { useRef, useState } from 'react';
import { api, compress } from './api';

export default function CreatePost({ onCreated }) {
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();

  const pick = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try { setImage(await compress(file)); setError(''); }
    catch { setError('Could not read that image'); }
  };
  const reset = () => { setImage(''); fileRef.current.value = ''; };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      onCreated(await api('/posts', { text, image }));
      setText(''); reset();
    } catch (err) { setError(err.message); }
    setBusy(false);
  };

  return (
    <form className="card" onSubmit={submit}>
      <h2>New post</h2>
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="What's on your mind?" maxLength="1000" />
      {image && <><img src={image} alt="Selected" /><button type="button" className="link" onClick={reset}>Remove image</button></>}
      {error && <p className="error">{error}</p>}
      <div className="row">
        <label className="pick">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="9" cy="9" r="2" /><path d="M21 16l-5-5L5 21" /></svg>
          {image ? 'Change photo' : 'Add photo'}
          <input ref={fileRef} type="file" accept="image/*" onChange={pick} />
        </label>
        <button className="primary" disabled={busy || (!text.trim() && !image)}>{busy ? 'Sharing…' : 'Share'}</button>
      </div>
    </form>
  );
}
