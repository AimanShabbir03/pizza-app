import { io } from 'socket.io-client';

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

export const connectSocket = () => io('/', { auth: { token: localStorage.getItem('token') } });
export const rupees = n => 'Rs. ' + Number(n).toLocaleString('en-PK');
