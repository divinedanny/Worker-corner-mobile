/**
 * WorkersCorner - QA Checklist
 * Comprehensive testing checklist for all app features
 * Sprint 6: Final QA validation before release
 *
 * Status values: 'pending' | 'pass' | 'fail' | 'na'
 */

export type QAStatus = 'pending' | 'pass' | 'fail' | 'na';

export interface QACheckItem {
  description: string;
  status: QAStatus;
  notes?: string;
  platform?: ('ios' | 'android')[];
}

export interface QAChecklistSection {
  title: string;
  description: string;
  critical: boolean; // Block release if any critical item fails
  items: QACheckItem[];
}

// ============================
// QA Checklist Data
// ============================

export const qaChecklist: Record<string, QAChecklistSection> = {
  registration: {
    title: 'Registration Flow',
    description: 'User sign-up with cascading dropdowns and role assignment',
    critical: true,
    items: [
      {
        description: 'All 3 dropdowns cascade correctly (Classification > Industry > Profession)',
        status: 'pending',
      },
      {
        description: 'Primary classification forces Individual role',
        status: 'pending',
      },
      {
        description: 'Secondary/Tertiary forces Provider role',
        status: 'pending',
      },
      {
        description: 'Label changes: Profession vs Skills based on classification',
        status: 'pending',
      },
      {
        description: 'Validation on all required fields (email, phone, password)',
        status: 'pending',
      },
      {
        description: 'Password strength indicator shown',
        status: 'pending',
      },
      {
        description: 'Duplicate email shows appropriate error',
        status: 'pending',
      },
      {
        description: 'Successful registration redirects to correct onboarding',
        status: 'pending',
      },
      {
        description: 'Invite code flow works (optional)',
        status: 'pending',
        platform: ['ios', 'android'],
      },
      {
        description: 'Keyboard avoiding view works on all screen sizes',
        status: 'pending',
      },
    ],
  },

  auth: {
    title: 'Authentication',
    description: 'Login, token management, and session handling',
    critical: true,
    items: [
      {
        description: 'Login with valid credentials succeeds',
        status: 'pending',
      },
      {
        description: 'Login with invalid credentials shows error message',
        status: 'pending',
      },
      {
        description: 'JWT token stored securely in Keychain/Keystore',
        status: 'pending',
      },
      {
        description: 'JWT token refresh works before expiry',
        status: 'pending',
      },
      {
        description: 'JWT token refresh handles network failure gracefully',
        status: 'pending',
      },
      {
        description: 'Logout clears all stored data (token, user, cache)',
        status: 'pending',
      },
      {
        description: 'Role-based navigation redirects correctly on login',
        status: 'pending',
      },
      {
        description: 'Biometric login works (Face ID / Fingerprint)',
        status: 'pending',
      },
      {
        description: 'Forgot password flow sends email',
        status: 'pending',
      },
      {
        description: 'Deep link from password reset email works',
        status: 'pending',
      },
    ],
  },

  profile: {
    title: 'Profile & Vetting',
    description: 'Profile completion, document upload, and approval workflow',
    critical: true,
    items: [
      {
        description: 'Profile blocker prevents app access until complete (Individual)',
        status: 'pending',
      },
      {
        description: 'Document upload validates file type (PDF, JPG, PNG)',
        status: 'pending',
      },
      {
        description: 'Document upload validates file size (< 5MB)',
        status: 'pending',
      },
      {
        description: 'Vetting status updates correctly after document submission',
        status: 'pending',
      },
      {
        description: 'Vetting PENDING shows approval pending screen',
        status: 'pending',
      },
      {
        description: 'Vetting APPROVED grants full app access',
        status: 'pending',
      },
      {
        description: 'Vetting REJECTED shows rejection screen with reasons',
        status: 'pending',
      },
      {
        description: 'Rejection recovery: can update and resubmit documents',
        status: 'pending',
      },
      {
        description: 'Provider selection works for new individuals',
        status: 'pending',
      },
      {
        description: 'Profile photo upload with cropping works',
        status: 'pending',
      },
    ],
  },

  search: {
    title: 'Search & Discovery',
    description: 'Map view, list view, filters, and distance calculations',
    critical: true,
    items: [
      {
        description: 'Map view loads within 2 seconds',
        status: 'pending',
      },
      {
        description: 'Map view shows service pins at correct locations',
        status: 'pending',
      },
      {
        description: 'Map clustering works with many pins (> 50)',
        status: 'pending',
      },
      {
        description: 'List view sorted by distance (nearest first)',
        status: 'pending',
      },
      {
        description: 'Filters apply correctly (price, rating, availability)',
        status: 'pending',
      },
      {
        description: 'Search results exclude unapproved/unvetted workers',
        status: 'pending',
      },
      {
        description: 'Distance calculation is accurate (< 5% error)',
        status: 'pending',
      },
      {
        description: 'Search debounce prevents excessive API calls (300ms)',
        status: 'pending',
      },
      {
        description: 'Empty search state shows friendly illustration + CTA',
        status: 'pending',
      },
      {
        description: 'Pull-to-refresh works on list view',
        status: 'pending',
      },
    ],
  },

  booking: {
    title: 'Booking & Checkout',
    description: 'Service booking, payment, and status tracking',
    critical: true,
    items: [
      {
        description: 'Checkout calculates total correctly (rate x duration + fees)',
        status: 'pending',
      },
      {
        description: 'Debt blocker shows when outstanding balance > 0',
        status: 'pending',
      },
      {
        description: 'Stripe PaymentSheet displays correctly',
        status: 'pending',
      },
      {
        description: 'Payment succeeds with valid card',
        status: 'pending',
      },
      {
        description: 'Payment fails gracefully with invalid card',
        status: 'pending',
      },
      {
        description: 'Status timeline updates correctly after payment',
        status: 'pending',
      },
      {
        description: 'Cancellation warning with countdown timer works',
        status: 'pending',
      },
      {
        description: 'Cancellation fee calculated correctly (< 24h)',
        status: 'pending',
      },
      {
        description: 'Rating modal captures stars, comment, and tags',
        status: 'pending',
      },
      {
        description: 'Receipt generated and emailed after completion',
        status: 'pending',
      },
    ],
  },

  execution: {
    title: 'Job Execution',
    description: 'Worker movement tracking and job completion flow',
    critical: true,
    items: [
      {
        description: 'Start movement updates booking status to ON_THE_MOVE',
        status: 'pending',
      },
      {
        description: 'GPS location updates sent at 30s intervals while moving',
        status: 'pending',
      },
      {
        description: 'Arrived button stops location tracking',
        status: 'pending',
      },
      {
        description: 'Complete job triggers worker-side notification',
        status: 'pending',
      },
      {
        description: 'Customer confirm with rating works',
        status: 'pending',
      },
      {
        description: 'Payment released after dual confirmation',
        status: 'pending',
      },
      {
        description: 'Extra charges flow works (request > approve > pay)',
        status: 'pending',
      },
      {
        description: 'Execution screen shows correct timer/elapsed time',
        status: 'pending',
      },
    ],
  },

  chat: {
    title: 'Chat & Messaging',
    description: 'Real-time messaging, read receipts, and notifications',
    critical: false,
    items: [
      {
        description: 'Messages appear in real-time (< 100ms latency)',
        status: 'pending',
      },
      {
        description: 'Read receipts update when recipient opens thread',
        status: 'pending',
      },
      {
        description: 'Unread badge shows correct count on tab bar',
        status: 'pending',
      },
      {
        description: 'Typing indicator displays when other user types',
        status: 'pending',
      },
      {
        description: 'Push notification opens correct chat thread',
        status: 'pending',
      },
      {
        description: 'Message history loads with pagination',
        status: 'pending',
      },
      {
        description: 'Image sharing in chat works',
        status: 'pending',
      },
      {
        description: 'Message status shows sent/delivered/read',
        status: 'pending',
      },
    ],
  },

  push: {
    title: 'Push Notifications',
    description: 'FCM integration, token management, and all notification types',
    critical: true,
    items: [
      {
        description: 'FCM token registered on login',
        status: 'pending',
      },
      {
        description: 'FCM token cleared on logout',
        status: 'pending',
      },
      {
        description: 'All booking notifications work (accepted, on move, arrived, completed)',
        status: 'pending',
      },
      {
        description: 'Chat notification deep-links to correct thread',
        status: 'pending',
      },
      {
        description: 'Notification handled when app in foreground',
        status: 'pending',
      },
      {
        description: 'Notification handled when app in background',
        status: 'pending',
      },
      {
        description: 'Notification handled when app killed (cold start)',
        status: 'pending',
      },
      {
        description: 'Token refresh handled without re-login',
        status: 'pending',
      },
      {
        description: 'Local notification displayed for chat in foreground',
        status: 'pending',
      },
    ],
  },

  payments: {
    title: 'Payments & Escrow',
    description: 'Stripe integration, escrow, payouts, and refunds',
    critical: true,
    items: [
      {
        description: 'Stripe PaymentSheet renders correctly',
        status: 'pending',
      },
      {
        description: 'Payment intent created before sheet presented',
        status: 'pending',
      },
      {
        description: '3D Secure authentication handled',
        status: 'pending',
      },
      {
        description: 'Escrow funds held until job completion',
        status: 'pending',
      },
      {
        description: 'Worker payout processed after dual confirmation',
        status: 'pending',
      },
      {
        description: 'Platform fee (2%) calculated and deducted correctly',
        status: 'pending',
      },
      {
        description: 'Refund processed for cancelled bookings',
        status: 'pending',
      },
      {
        description: 'Payment history shows in profile',
        status: 'pending',
      },
    ],
  },

  performance: {
    title: 'Performance & Optimization',
    description: 'App speed, battery usage, and memory management',
    critical: true,
    items: [
      {
        description: 'App launch time < 3 seconds (cold start)',
        status: 'pending',
      },
      {
        description: 'Map loads within 2 seconds',
        status: 'pending',
      },
      {
        description: 'Search results appear within 1 second',
        status: 'pending',
      },
      {
        description: 'Chat message send/receive < 100ms',
        status: 'pending',
      },
      {
        description: 'List scroll maintains 60fps (no dropped frames)',
        status: 'pending',
      },
      {
        description: 'Image lazy loading works (placeholder > blur > loaded)',
        status: 'pending',
      },
      {
        description: 'Skeleton screens shown during all loading states',
        status: 'pending',
      },
      {
        description: 'No memory leaks in WebSocket connections',
        status: 'pending',
      },
      {
        description: 'GPS battery drain optimized (throttled to 30s)',
        status: 'pending',
      },
      {
        description: 'Image caching reduces network requests',
        status: 'pending',
      },
      {
        description: 'FlatList replaced with FlashList for all lists',
        status: 'pending',
      },
    ],
  },

  deepLinking: {
    title: 'Deep Linking',
    description: 'Universal links and app scheme routing',
    critical: true,
    items: [
      {
        description: 'workerscorner:// scheme opens correct screens',
        status: 'pending',
      },
      {
        description: 'https://workerscorner.com universal links work',
        status: 'pending',
      },
      {
        description: '/booking/:bookingId navigates to tracking screen',
        status: 'pending',
      },
      {
        description: '/chat/:threadId opens correct conversation',
        status: 'pending',
      },
      {
        description: '/service/:serviceId shows service details',
        status: 'pending',
      },
      {
        description: 'Deep link from killed state works',
        status: 'pending',
      },
      {
        description: 'Deep link from background works',
        status: 'pending',
      },
      {
        description: 'Fallback screen shown for invalid URLs',
        status: 'pending',
      },
    ],
  },

  offline: {
    title: 'Offline & Network Handling',
    description: 'Connectivity detection and offline UX',
    critical: false,
    items: [
      {
        description: 'Offline banner shown when connection lost',
        status: 'pending',
      },
      {
        description: 'Cached data displayed when offline',
        status: 'pending',
      },
      {
        description: 'Retry button attempts to re-fetch',
        status: 'pending',
      },
      {
        description: 'Form submissions queued when offline',
        status: 'pending',
      },
      {
        description: 'Reconnection syncs pending changes',
        status: 'pending',
      },
    ],
  },

  accessibility: {
    title: 'Accessibility',
    description: 'Screen readers, font scaling, and keyboard navigation',
    critical: false,
    items: [
      {
        description: 'Screen reader labels on all interactive elements',
        status: 'pending',
      },
      {
        description: 'Dynamic font scaling supported',
        status: 'pending',
      },
      {
        description: 'Sufficient color contrast (WCAG AA)',
        status: 'pending',
      },
      {
        description: 'Focus visible on all tappable elements',
        status: 'pending',
      },
      {
        description: 'No gestures required for core functionality',
        status: 'pending',
      },
    ],
  },

  appStore: {
    title: 'App Store Compliance',
    description: 'Metadata, screenshots, and store requirements',
    critical: true,
    items: [
      {
        description: 'App Store listing metadata complete (title, description, keywords)',
        status: 'pending',
        platform: ['ios'],
      },
      {
        description: 'Play Store listing metadata complete',
        status: 'pending',
        platform: ['android'],
      },
      {
        description: 'Screenshots provided for all required devices',
        status: 'pending',
        platform: ['ios', 'android'],
      },
      {
        description: 'Privacy policy URL provided',
        status: 'pending',
        platform: ['ios', 'android'],
      },
      {
        description: 'Terms of service URL provided',
        status: 'pending',
        platform: ['ios', 'android'],
      },
      {
        description: 'Age rating questionnaire completed',
        status: 'pending',
        platform: ['ios', 'android'],
      },
      {
        description: 'App review guidelines compliance verified',
        status: 'pending',
        platform: ['ios'],
      },
      {
        description: 'Data safety form completed (Play Store)',
        status: 'pending',
        platform: ['android'],
      },
    ],
  },
};

// ============================
// QA Summary Helpers
// ============================

/**
 * Get summary statistics for the entire checklist
 */
export const getQASummary = (): {
  total: number;
  passing: number;
  failing: number;
  pending: number;
  criticalOpen: number;
  overallProgress: number;
} => {
  let total = 0;
  let passing = 0;
  let failing = 0;
  let pending = 0;
  let criticalOpen = 0;

  Object.values(qaChecklist).forEach(section => {
    section.items.forEach(item => {
      total++;
      switch (item.status) {
        case 'pass':
          passing++;
          break;
        case 'fail':
          failing++;
          if (section.critical) criticalOpen++;
          break;
        case 'pending':
          pending++;
          if (section.critical) criticalOpen++;
          break;
      }
    });
  });

  return {
    total,
    passing,
    failing,
    pending,
    criticalOpen,
    overallProgress: Math.round((passing / total) * 100),
  };
};

/**
 * Get items by status for a specific section
 */
export const getItemsByStatus = (
  sectionKey: string,
  status: QAStatus,
): QACheckItem[] => {
  const section = qaChecklist[sectionKey];
  if (!section) return [];
  return section.items.filter(item => item.status === status);
};

/**
 * Check if app is ready for release
 * All critical items must be passing
 */
export const isReleaseReady = (): {
  ready: boolean;
  blockingIssues: string[];
} => {
  const blockingIssues: string[] = [];

  Object.entries(qaChecklist).forEach(([key, section]) => {
    if (!section.critical) return;
    section.items.forEach(item => {
      if (item.status === 'fail' || item.status === 'pending') {
        blockingIssues.push(`[${section.title}] ${item.description}`);
      }
    });
  });

  return {
    ready: blockingIssues.length === 0,
    blockingIssues,
  };
};

/**
 * Generate QA report as markdown
 */
export const generateQAReport = (): string => {
  const summary = getQASummary();
  const releaseCheck = isReleaseReady();

  let report = `# WorkersCorner QA Report\n\n`;
  report += `**Generated:** ${new Date().toISOString()}\n\n`;
  report += `## Summary\n\n`;
  report += `- **Total Items:** ${summary.total}\n`;
  report += `- **Passing:** ${summary.passing} (${summary.overallProgress}%)\n`;
  report += `- **Failing:** ${summary.failing}\n`;
  report += `- **Pending:** ${summary.pending}\n`;
  report += `- **Critical Open:** ${summary.criticalOpen}\n`;
  report += `- **Release Ready:** ${releaseCheck.ready ? 'YES' : 'NO'}\n\n`;

  if (!releaseCheck.ready) {
    report += `## Blocking Issues\n\n`;
    releaseCheck.blockingIssues.forEach(issue => {
      report += `- [ ] ${issue}\n`;
    });
    report += `\n`;
  }

  report += `## Section Details\n\n`;
  Object.entries(qaChecklist).forEach(([key, section]) => {
    const sectionPassing = section.items.filter(i => i.status === 'pass').length;
    const sectionTotal = section.items.length;
    const emoji =
      sectionPassing === sectionTotal
        ? '\u2705'
        : section.critical
        ? '\u274c'
        : '\u26a0\ufe0f';
    report += `### ${emoji} ${section.title}${section.critical ? ' (CRITICAL)' : ''}\n\n`;
    report += `Progress: ${sectionPassing}/${sectionTotal}\n\n`;
    section.items.forEach(item => {
      const statusEmoji =
        item.status === 'pass'
          ? '\u2705'
          : item.status === 'fail'
          ? '\u274c'
          : item.status === 'na'
          ? '\u2b1c'
          : '\u25cb\ufe0f';
      report += `- ${statusEmoji} ${item.description}\n`;
    });
    report += `\n`;
  });

  return report;
};

export default qaChecklist;
