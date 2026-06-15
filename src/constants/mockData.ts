export const voiceCommands = [
  "Hey Vision, what's ahead?",
  'Hey Vision, take me home.',
  'Describe this scene.',
  'What object is in front of me?',
];

export const historyItems = [
  { id: '1', title: 'Staircase ahead', time: '2:28 PM', type: 'detections', day: 'Today', icon: 'warning' },
  { id: '2', title: 'Car approaching', time: '2:26 PM', type: 'detections', day: 'Today', icon: 'car' },
  { id: '3', title: 'Turn right', time: '2:20 PM', type: 'navigation', day: 'Today', icon: 'navigate' },
  { id: '4', title: 'Coffee Mug', time: '2:15 PM', type: 'scenes', day: 'Today', icon: 'cafe' },
  { id: '5', title: 'Crosswalk', time: '6:45 PM', type: 'detections', day: 'Yesterday', icon: 'walk' },
  { id: '6', title: 'Chair', time: '6:30 PM', type: 'scenes', day: 'Yesterday', icon: 'cube' },
] as const;

export const teamContacts = {
  university: 'Multimedia University (Melaka)',
  team: 'Ninja',
  teacher: 'Poh Li Zhe',
  emails: [
    'JAERAN.OSAMAH.NABIL@student.mmu.edu.my',
    'THABIT.HUSSEIN.ABBOD@student.mmu.edu.my',
    'SHARAFUDDIN.MOHAMMED.ABDU@student.mmu.edu.my',
  ],
};
