/**
 * SessionKickoutHandler
 * 
 * Listens for session kickout events and navigates to AccountInUse screen
 */

import { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';

const SessionKickoutHandler = () => {
  const navigation = useNavigation();
  const { kickedOutInfo, clearKickedOutInfo } = useAuth();

  useEffect(() => {
    if (kickedOutInfo) {
      console.log('🔔 Kickout detected, navigating to AccountInUse screen');
      
      // Navigate to AccountInUse screen
      navigation.reset({
        index: 0,
        routes: [
          {
            name: 'AccountInUse',
            params: {
              deviceName: kickedOutInfo.deviceName,
              timestamp: kickedOutInfo.timestamp,
            },
          },
        ],
      });
      
      // Clear the kickout info
      clearKickedOutInfo();
    }
  }, [kickedOutInfo]);

  return null; // This component doesn't render anything
};

export default SessionKickoutHandler;



