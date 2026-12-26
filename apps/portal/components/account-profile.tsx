'use client';

import { UserProfile } from '@clerk/nextjs';
import { usePortalTheme } from './portal-theme';

export function AccountProfile() {
  const { theme } = usePortalTheme();
  const dark = theme === 'dark';
  // Clerk owns the identity UI, verification and credential operations.
  // Nothing here writes application roles, payments or credentials.
  return (
    <UserProfile
      routing="hash"
      appearance={{
        variables: {
          colorPrimary: dark ? '#e5c27b' : '#8b651f',
          colorBackground: dark ? '#132638' : '#ffffff',
          colorText: dark ? '#eef4fb' : '#102a43',
          colorTextSecondary: dark ? '#bccbda' : '#465d72',
          colorTextOnPrimaryBackground: dark ? '#102030' : '#ffffff',
          colorInputBackground: dark ? '#0d1e2e' : '#fafaf8',
          colorInputText: dark ? '#eef4fb' : '#102a43',
          colorNeutral: dark ? '#d9e7f2' : '#102a43',
          colorDanger: dark ? '#ffa6a1' : '#b42318',
          borderRadius: '0.6rem',
          fontFamily: 'inherit',
        },
        elements: {
          rootBox: { width: '100%', maxWidth: '100%' },
          cardBox: { width: '100%', maxWidth: '100%', boxShadow: 'none' },
          card: { width: '100%', maxWidth: '100%' },
          formFieldInput: { minHeight: '44px' },
          formButtonPrimary: { minHeight: '44px' },
        },
      }}
    />
  );
}
