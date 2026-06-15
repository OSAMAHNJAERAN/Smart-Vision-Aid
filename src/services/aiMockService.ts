const wait = (ms = 550) => new Promise((resolve) => setTimeout(resolve, ms));

export async function detectHazards() {
  await wait();
  return { label: 'Car Approaching', distance: '5 meters ahead', confidence: 0.92, simulation: true };
}

export async function recognizeObject() {
  await wait();
  return {
    name: 'Coffee Mug',
    confidence: 0.98,
    status: 'High',
    description: 'A white ceramic coffee mug with a handle on the right side. It is placed on a wooden table.',
    actions: ['Safe to use', 'Contains hot liquid', 'Handle on the right'],
    simulation: true,
  };
}

export async function describeScene() {
  await wait();
  return {
    description: 'You are in a living room. There is a sofa in front of you, a coffee table, a plant on the left, and a painting on the wall.',
    simulation: true,
  };
}

export async function startNavigation() {
  await wait();
  return {
    instruction: 'Turn right in 50 meters',
    nextInstruction: 'Then go straight for 120 meters',
    duration: '12 min',
    distance: '1.1 km',
    eta: '2:45 PM',
    simulation: true,
  };
}

export async function processCameraFrame() {
  return detectHazards();
}
