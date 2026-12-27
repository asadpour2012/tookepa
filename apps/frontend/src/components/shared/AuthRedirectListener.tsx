'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export function AuthRedirectListener() {
  const router = useRouter();

  useEffect(() => {
    const onAuthenticationRequired = () => {
      router.replace('/login');
    };

    window.addEventListener('tookepa-auth-required', onAuthenticationRequired);
    return () => {
      window.removeEventListener(
        'tookepa-auth-required',
        onAuthenticationRequired,
      );
    };
  }, [router]);

  return null;
}
