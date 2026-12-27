import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User, Post } from './models.js';

const { MONGO_URI, JWT_SECRET, PORT = 5000 } = process.env;
const app = express();
app.use(cors());
app.use(express.json({ limit: '3mb' }));

const fail = (res, message, code = 400) => res.status(code).json({ message });
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const session = (u) => ({
  token: jwt.sign({ id: u._id, username: u.username }, JWT_SECRET, { expiresIn: '7d' }),
  username: u.username
});

// Usernames identify likes, so they must be unique
app.post('/api/auth/signup', async (req, res) => {
  const username = str(req.body?.username), email = str(req.body?.email).toLowerCase(), password = str(req.body?.password);
  if (!username || !/^\S+@\S+\.\S+$/.test(email) || password.length < 6)
    return fail(res, 'Enter a username, a valid email and a password of 6+ characters');
  if (await User.exists({ email })) return fail(res, 'This email is already registered');
  if (await User.exists({ username }).collation({ locale: 'en', strength: 2 })) return fail(res, 'This username is taken');
  const user = await User.create({ username, email, password: await bcrypt.hash(password, 10) });
  res.status(201).json(session(user));
});

app.post('/api/auth/login', async (req, res) => {
  const user = await User.findOne({ email: str(req.body?.email).toLowerCase() });
  if (!user || !(await bcrypt.compare(str(req.body?.password), user.password)))
    return fail(res, 'Wrong email or password', 401);
  res.json(session(user));
});

// Protects the routes below
const auth = (req, res, next) => {
  try {
    req.user = jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET);
    next();
  } catch {
    fail(res, 'Please log in again', 401);
  }
};

// Public feed with cursor pagination: ?before=<last post id>
app.get('/api/posts', async (req, res) => {
  const filter = mongoose.isValidObjectId(req.query.before) ? { _id: { $lt: req.query.before } } : {};
  const found = await Post.find(filter).sort({ _id: -1 }).limit(6).lean();
  res.json({ posts: found.slice(0, 5), hasMore: found.length > 5 });
});

app.post('/api/posts', auth, async (req, res) => {
  const text = str(req.body?.text), image = str(req.body?.image);
  if (!text && !image) return fail(res, 'Add some text or an image');
  if (image && !image.startsWith('data:image/')) return fail(res, 'Invalid image');
  const post = await Post.create({ author: req.user.id, username: req.user.username, text, image });
  res.status(201).json(post);
});

// Toggle like
app.post('/api/posts/:id/like', auth, async (req, res) => {
  const { username } = req.user;
  const post = await Post.findById(req.params.id);
  if (!post) return fail(res, 'Post not found', 404);
  const update = post.likes.includes(username) ? { $pull: { likes: username } } : { $addToSet: { likes: username } };
  res.json(await Post.findByIdAndUpdate(post._id, update, { new: true }));
});

app.post('/api/posts/:id/comments', auth, async (req, res) => {
  const text = str(req.body?.text);
  if (!text || text.length > 300) return fail(res, 'Comment must be 1 to 300 characters');
  const post = await Post.findByIdAndUpdate(req.params.id,
    { $push: { comments: { username: req.user.username, text } } }, { new: true });
  post ? res.json(post) : fail(res, 'Post not found', 404);
});

// Edit or delete your own post
const ownPost = async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return fail(res, 'Post not found', 404);
  if (String(post.author) !== req.user.id) return fail(res, 'You can only change your own post', 403);
  return post;
};

app.patch('/api/posts/:id', auth, async (req, res) => {
  const post = await ownPost(req, res);
  if (!post?.save) return;
  const text = str(req.body?.text);
  if (!text && !post.image) return fail(res, 'A post without an image needs text');
  post.set({ text, edited: true });
  res.json(await post.save());
});

app.delete('/api/posts/:id', auth, async (req, res) => {
  const post = await ownPost(req, res);
  if (!post?.save) return;
  await post.deleteOne();
  res.json({ ok: true });
});

// Edit your comment; delete your comment or any comment on your post
app.patch('/api/posts/:id/comments/:cid', auth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  const comment = post?.comments.id(req.params.cid);
  if (!comment) return fail(res, 'Comment not found', 404);
  if (comment.username !== req.user.username) return fail(res, 'Not your comment', 403);
  const text = str(req.body?.text);
  if (!text || text.length > 300) return fail(res, 'Comment must be 1 to 300 characters');
  comment.set({ text, edited: true });
  res.json(await post.save());
});

app.delete('/api/posts/:id/comments/:cid', auth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  const comment = post?.comments.id(req.params.cid);
  if (!comment) return fail(res, 'Comment not found', 404);
  if (comment.username !== req.user.username && String(post.author) !== req.user.id)
    return fail(res, 'You cannot delete this comment', 403);
  comment.deleteOne();
  res.json(await post.save());
});

app.use((err, req, res, next) => {
  console.error(err);
  fail(res, err.status === 413 ? 'Image is too large' : 'Something went wrong', err.status || 500);
});

await mongoose.connect(MONGO_URI);
app.listen(PORT, () => console.log(`API running on ${PORT}`));
