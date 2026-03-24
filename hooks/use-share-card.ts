import { useRef, useCallback, useState } from 'react';
import { View } from 'react-native';

export function useShareCard() {
  const cardRef = useRef<View>(null);
  const [sharing, setSharing] = useState(false);

  const shareCard = useCallback(async () => {
    // Share card feature temporarily disabled
  }, []);

  return { cardRef, shareCard, sharing };
}
