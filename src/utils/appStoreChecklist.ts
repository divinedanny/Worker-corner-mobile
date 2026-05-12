/**
 * WorkersCorner - App Store Preparation Checklist
 * Comprehensive pre-release checklist for iOS and Android
 * Sprint 6: App store readiness
 */

export interface ChecklistItem {
  task: string;
  platform: ('ios' | 'android' | 'both')[];
  required: boolean;
  status: 'pending' | 'done' | 'na';
  notes?: string;
}

export interface ChecklistSection {
  title: string;
  description: string;
  items: ChecklistItem[];
}

// ============================
// Checklist Data
// ============================

export const appStoreChecklist: ChecklistSection[] = [
  {
    title: 'App Store Assets',
    description: 'Screenshots, icons, and promotional materials',
    items: [
      {
        task: 'App icon (1024x1024 PNG, no transparency)',
        platform: ['both'],
        required: true,
        status: 'pending',
        notes: 'iOS: Upload via App Store Connect. Android: ic_launcher_foreground/background',
      },
      {
        task: 'iPhone 6.5" display screenshots (5 required)',
        platform: ['ios'],
        required: true,
        status: 'pending',
        notes: 'iPhone 11 Pro Max / iPhone 14 Plus: 1284x2778px',
      },
      {
        task: 'iPhone 6.7" display screenshots (5 required)',
        platform: ['ios'],
        required: true,
        status: 'pending',
        notes: 'iPhone 14 Pro Max: 1290x2796px',
      },
      {
        task: 'iPhone 5.5" display screenshots (5 required)',
        platform: ['ios'],
        required: true,
        status: 'pending',
        notes: 'iPhone 8 Plus: 1242x2208px',
      },
      {
        task: 'iPad Pro (6th gen) 12.9" screenshots (5 required)',
        platform: ['ios'],
        required: true,
        status: 'pending',
        notes: 'iPad Pro 12.9": 2048x2732px',
      },
      {
        task: 'iPad Pro (6th gen) 11" screenshots (optional)',
        platform: ['ios'],
        required: false,
        status: 'na',
        notes: 'iPad Pro 11": 1668x2388px',
      },
      {
        task: 'Android phone screenshots (4-8 required)',
        platform: ['android'],
        required: true,
        status: 'pending',
        notes: '1080x1920px or 1080x2160px (16:9 or 18:9)',
      },
      {
        task: 'Android 7" tablet screenshots (optional)',
        platform: ['android'],
        required: false,
        status: 'na',
      },
      {
        task: 'Android 10" tablet screenshots (optional)',
        platform: ['android'],
        required: false,
        status: 'na',
      },
      {
        task: 'App preview video (15-30 seconds, optional)',
        platform: ['ios'],
        required: false,
        status: 'na',
        notes: 'MP4/H.264, up to 500MB',
      },
    ],
  },
  {
    title: 'App Store Metadata',
    description: 'Text content for store listings',
    items: [
      {
        task: 'App name (30 chars iOS, 50 chars Android)',
        platform: ['both'],
        required: true,
        status: 'done',
        notes: 'WorkersCorner - Find Skilled Workers',
      },
      {
        task: 'iOS subtitle (30 chars)',
        platform: ['ios'],
        required: true,
        status: 'done',
        notes: 'Find Skilled Workers Near You',
      },
      {
        task: 'Android short description (80 chars)',
        platform: ['android'],
        required: true,
        status: 'done',
        notes: 'Find and hire verified skilled workers - from handymen to executives.',
      },
      {
        task: 'Full description (4000 chars)',
        platform: ['both'],
        required: true,
        status: 'done',
      },
      {
        task: 'Keywords (100 chars, iOS only)',
        platform: ['ios'],
        required: true,
        status: 'done',
        notes: 'workers skilled plumber electrician cleaner handyman services hire booking',
      },
      {
        task: 'Promotional text (170 chars, iOS)',
        platform: ['ios'],
        required: true,
        status: 'done',
      },
      {
        task: 'What\'s New / Release notes',
        platform: ['both'],
        required: true,
        status: 'done',
      },
      {
        task: 'Feature graphic (1024x500, Android only)',
        platform: ['android'],
        required: true,
        status: 'pending',
      },
    ],
  },
  {
    title: 'Compliance & Legal',
    description: 'Required legal and compliance documentation',
    items: [
      {
        task: 'Privacy Policy URL',
        platform: ['both'],
        required: true,
        status: 'done',
        notes: 'https://workerscorner.com/privacy',
      },
      {
        task: 'Terms of Service URL',
        platform: ['both'],
        required: true,
        status: 'done',
        notes: 'https://workerscorner.com/terms',
      },
      {
        task: 'Support URL',
        platform: ['both'],
        required: true,
        status: 'done',
        notes: 'https://workerscorner.com/support',
      },
      {
        task: 'Marketing URL (iOS)',
        platform: ['ios'],
        required: false,
        status: 'done',
        notes: 'https://workerscorner.com',
      },
      {
        task: 'iOS App Privacy manifest (PrivacyInfo.xcprivacy)',
        platform: ['ios'],
        required: true,
        status: 'done',
        notes: 'Included in Info.plist with data usage declarations',
      },
      {
        task: 'Android Data Safety Form',
        platform: ['android'],
        required: true,
        status: 'pending',
        notes: 'Complete in Google Play Console',
      },
      {
        task: 'Age rating (questionnaire)',
        platform: ['both'],
        required: true,
        status: 'pending',
      },
      {
        task: 'Content rating (ESRB/PEGI)',
        platform: ['android'],
        required: true,
        status: 'pending',
      },
    ],
  },
  {
    title: 'Permissions Justification',
    description: 'Explain why each permission is needed',
    items: [
      {
        task: 'Location permission (When In Use)',
        platform: ['both'],
        required: true,
        status: 'done',
        notes: 'Finding nearby workers, showing map pins, distance calculation',
      },
      {
        task: 'Location permission (Always/Background)',
        platform: ['both'],
        required: true,
        status: 'done',
        notes: 'Tracking worker arrival during active bookings only',
      },
      {
        task: 'Camera permission',
        platform: ['both'],
        required: true,
        status: 'done',
        notes: 'Document uploads for vetting, profile photos',
      },
      {
        task: 'Photo Library permission',
        platform: ['both'],
        required: true,
        status: 'done',
        notes: 'Selecting documents/photos for upload',
      },
      {
        task: 'Microphone permission',
        platform: ['both'],
        required: true,
        status: 'done',
        notes: 'Future voice messaging feature in chat',
      },
      {
        task: 'Push notification permission',
        platform: ['both'],
        required: true,
        status: 'done',
        notes: 'Booking status updates, chat messages',
      },
    ],
  },
  {
    title: 'Technical Requirements',
    description: 'Platform-specific technical checklist',
    items: [
      {
        task: 'iOS: Minimum version (iOS 14.0)',
        platform: ['ios'],
        required: true,
        status: 'done',
        notes: 'Set in Xcode project settings',
      },
      {
        task: 'iOS: Device support (iPhone/iPad)',
        platform: ['ios'],
        required: true,
        status: 'done',
        notes: 'Universal app - portrait only on iPhone',
      },
      {
        task: 'iOS: Bitcode disabled (for faster builds)',
        platform: ['ios'],
        required: true,
        status: 'done',
      },
      {
        task: 'iOS: Associated Domains for universal links',
        platform: ['ios'],
        required: true,
        status: 'done',
        notes: 'applinks:workerscorner.com configured',
      },
      {
        task: 'Android: Min SDK 24 (Android 7.0)',
        platform: ['android'],
        required: true,
        status: 'done',
      },
      {
        task: 'Android: Target SDK 34 (Android 14)',
        platform: ['android'],
        required: true,
        status: 'done',
      },
      {
        task: 'Android: App Bundle (AAB) format',
        platform: ['android'],
        required: true,
        status: 'done',
      },
      {
        task: 'Android: ProGuard/R8 enabled',
        platform: ['android'],
        required: true,
        status: 'done',
      },
      {
        task: 'Both: Deep linking configured',
        platform: ['both'],
        required: true,
        status: 'done',
      },
      {
        task: 'Both: Push notifications (FCM/APNs)',
        platform: ['both'],
        required: true,
        status: 'done',
      },
    ],
  },
  {
    title: 'Testing & QA',
    description: 'Pre-submission testing requirements',
    items: [
      {
        task: 'iOS: Test on physical device (iPhone)',
        platform: ['ios'],
        required: true,
        status: 'pending',
      },
      {
        task: 'iOS: Test on physical device (iPad)',
        platform: ['ios'],
        required: false,
        status: 'na',
      },
      {
        task: 'Android: Test on physical device (multiple)',
        platform: ['android'],
        required: true,
        status: 'pending',
      },
      {
        task: 'Deep link testing (all routes)',
        platform: ['both'],
        required: true,
        status: 'pending',
      },
      {
        task: 'Push notification testing (all states)',
        platform: ['both'],
        required: true,
        status: 'pending',
      },
      {
        task: 'Payment flow testing (Stripe test mode)',
        platform: ['both'],
        required: true,
        status: 'pending',
      },
      {
        task: 'Offline mode testing',
        platform: ['both'],
        required: true,
        status: 'pending',
      },
      {
        task: 'Background location testing',
        platform: ['both'],
        required: true,
        status: 'pending',
      },
      {
        task: 'App review account provided',
        platform: ['both'],
        required: true,
        status: 'done',
      },
      {
        task: 'Beta testing completed (TestFlight/Internal Testing)',
        platform: ['both'],
        required: true,
        status: 'pending',
      },
    ],
  },
  {
    title: 'Submission',
    description: 'Final submission steps',
    items: [
      {
        task: 'iOS: Archive and validate in Xcode',
        platform: ['ios'],
        required: true,
        status: 'pending',
      },
      {
        task: 'iOS: Upload to App Store Connect',
        platform: ['ios'],
        required: true,
        status: 'pending',
      },
      {
        task: 'iOS: Submit for App Review',
        platform: ['ios'],
        required: true,
        status: 'pending',
      },
      {
        task: 'Android: Build release AAB',
        platform: ['android'],
        required: true,
        status: 'pending',
      },
      {
        task: 'Android: Upload to Google Play Console',
        platform: ['android'],
        required: true,
        status: 'pending',
      },
      {
        task: 'Android: Complete Data Safety section',
        platform: ['android'],
        required: true,
        status: 'pending',
      },
      {
        task: 'Android: Submit for review',
        platform: ['android'],
        required: true,
        status: 'pending',
      },
    ],
  },
];

// ============================
// Checklist Helpers
// ============================

export const getChecklistSummary = (): {
  total: number;
  done: number;
  pending: number;
  na: number;
  requiredPending: number;
  progress: number;
} => {
  let total = 0;
  let done = 0;
  let pending = 0;
  let naCount = 0;
  let requiredPending = 0;

  appStoreChecklist.forEach(section => {
    section.items.forEach(item => {
      total++;
      switch (item.status) {
        case 'done':
          done++;
          break;
        case 'pending':
          pending++;
          if (item.required) requiredPending++;
          break;
        case 'na':
          naCount++;
          break;
      }
    });
  });

  return {
    total,
    done,
    pending,
    na: naCount,
    requiredPending,
    progress: Math.round((done / (total - naCount)) * 100),
  };
};

export const isReadyForSubmission = (): {
  ready: boolean;
  blockers: string[];
} => {
  const blockers: string[] = [];

  appStoreChecklist.forEach(section => {
    section.items.forEach(item => {
      if (item.required && item.status === 'pending') {
        blockers.push(`[${section.title}] ${item.task}`);
      }
    });
  });

  return {
    ready: blockers.length === 0,
    blockers,
  };
};

export default appStoreChecklist;
