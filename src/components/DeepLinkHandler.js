import { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import DeepLinkService from '../services/DeepLinkService';

/**
 * DeepLinkHandler - Handles deep links
 * 
 * This component must be rendered inside NavigationContainer and AuthProvider
 */
const DeepLinkHandler = () => {
  const navigation = useNavigation();
  const { user, loadFamilyInfo } = useAuth();

  useEffect(() => {
    // Initialize deep link handling
    const cleanup = DeepLinkService.initialize(navigation, user, loadFamilyInfo);
    
    return cleanup;
  }, [user]);

  return null; // This is a utility component, renders nothing
};

export default DeepLinkHandler;



