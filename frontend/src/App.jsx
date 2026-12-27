import { useEffect, useState } from 'react';
import { api } from './api';
import Auth from './Auth.jsx';
import CreatePost from './CreatePost.jsx';
import PostCard from './PostCard.jsx';

export default function App() {
  const [user, setUser] = useState(localStorage.getItem('username'));
  const [posts, setPosts] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = async (before) => {
    setLoading(true); setError('');
    try {
      const data = await api(`/posts${before ? `?before=${before}` : ''}`);
      setPosts((old) => (before ? [...old, ...data.posts] : data.posts));
      setHasMore(data.hasMore);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };
  useEffect(() => { if (user) load(); }, [user]);

  const login = ({ token, username }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('username', username);
    setUser(username);
  };
  const logout = () => { localStorage.clear(); setUser(null); setPosts([]); };
  const replace = (post) => setPosts((old) => old.map((p) => (p._id === post._id ? post : p)));

  if (!user) return <Auth onLogin={login} />;
  return (
    <>
      <header><h1>Social</h1><span>{user}</span><button onClick={logout}>Log out</button></header>
      <main>
        <CreatePost onCreated={(p) => setPosts((old) => [p, ...old])} />
        {error && <p className="error">{error} <button onClick={() => load()}>Retry</button></p>}
        {posts.map((p) => <PostCard key={p._id} post={p} user={user} onChange={replace} onExpired={logout} />)}
        {loading && <p className="note">Loading posts…</p>}
        {!loading && !error && !posts.length && <p className="note">No posts yet. Write the first one.</p>}
        {hasMore && !loading && <button className="more" onClick={() => load(posts.at(-1)._id)}>Load more</button>}
      </main>
    </>
  );
}
