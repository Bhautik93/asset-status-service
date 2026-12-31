'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function Home() {
  const [status, setStatus] = useState('loading...');

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<{ status: string }>('/health', { signal: controller.signal })
      .then((res) => setStatus(res.data.status))
      .catch(() => {
        if (!controller.signal.aborted) setStatus('error');
      });
    return () => controller.abort();
  }, []);

  return <main className="p-8">API status: {status}</main>;
}