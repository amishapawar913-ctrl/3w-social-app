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
      <h2>Create post</h2>
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="What's on your mind?" maxLength="1000" />
      {image && <><img src={image} alt="Selected" /><button type="button" className="link" onClick={reset}>Remove image</button></>}
      {error && <p className="error">{error}</p>}
      <div className="row">
        <input ref={fileRef} type="file" accept="image/*" onChange={pick} aria-label="Add image" />
        <button className="primary" disabled={busy || (!text.trim() && !image)}>{busy ? 'Posting…' : 'Post'}</button>
      </div>
    </form>
  );
}
