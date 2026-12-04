"use client";

import { ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { TrackingProvider } from './TrackingProvider';

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <TrackingProvider projectCode="main" enabled={true}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </TrackingProvider>
  );
}
