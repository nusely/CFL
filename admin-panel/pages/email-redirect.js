import { useRouter } from 'next/router';
import { useEffect, useState, useCallback } from 'react';

export default function EmailRedirect() {
  const router = useRouter();
  const { type, token } = router.query;
  const [countdown, setCountdown] = useState(3);
  const [isLoading, setIsLoading] = useState(true);

  const handleOpenApp = useCallback(() => {
    const deepLink = type === 'reset' 
      ? `cflhymnal://reset?token=${token}&type=recovery`
      : `cflhymnal://verify?token=${token}&type=email`;
    
    // Try multiple methods to open the app
    try {
      // Method 1: Direct assignment
      window.location.href = deepLink;
      
      // Method 2: Fallback with window.open
      setTimeout(() => {
        window.open(deepLink, '_self');
      }, 100);
      
      // Method 3: Create invisible link and click it
      setTimeout(() => {
        const link = document.createElement('a');
        link.href = deepLink;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }, 200);
    } catch (error) {
      console.error('Error opening app:', error);
      alert('Please manually open the CFL Hymnal app on your device.');
    }
  }, [type, token]);

  useEffect(() => {
    // Wait for router to be ready
    if (!router.isReady) return;
    setIsLoading(false);
    
    if (!type || !token) return;

    // Countdown timer
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          // Redirect to app using the same method as button
          handleOpenApp();
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [router.isReady, type, token, handleOpenApp]);

  // Show loading state while router is initializing
  if (isLoading) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.icon}>⏳</div>
          <h1 style={styles.title}>Loading...</h1>
          <p style={styles.text}>Please wait...</p>
        </div>
      </div>
    );
  }

  if (!type || !token) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.icon}>❌</div>
          <h1 style={styles.title}>Invalid Link</h1>
          <p style={styles.text}>
            This link is invalid or has expired. Please request a new one.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.icon}>
          {type === 'reset' ? '🔐' : '✉️'}
        </div>
        <h1 style={styles.title}>
          {type === 'reset' ? 'Reset Your Password' : 'Verify Your Email'}
        </h1>
        <p style={styles.text}>
          {type === 'reset' 
            ? 'Opening CFL Hymnal to reset your password...'
            : 'Opening CFL Hymnal to verify your email...'}
        </p>
        
        <div style={styles.countdown}>
          Opening in {countdown}...
        </div>

        <button onClick={handleOpenApp} style={styles.button}>
          Open CFL Hymnal Now
        </button>

        <div style={styles.instructions}>
          <p style={styles.instructionsTitle}>App not opening?</p>
          <ol style={styles.instructionsList}>
            <li>Make sure CFL Hymnal is installed on this device</li>
            <li>Tap the button above multiple times</li>
            <li>If prompted, select "Open with CFL Hymnal" or "Always"</li>
            <li>On some devices, you may need to long-press the button and select "Open"</li>
          </ol>
          <p style={{...styles.instructionsTitle, marginTop: '20px', fontSize: '12px', color: '#666'}}>
            Or manually open the CFL Hymnal app and complete the {type === 'reset' ? 'password reset' : 'verification'} there.
          </p>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%)',
    padding: '20px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  card: {
    background: 'white',
    borderRadius: '12px',
    padding: '40px',
    maxWidth: '500px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
  },
  icon: {
    fontSize: '64px',
    marginBottom: '20px',
  },
  title: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#2d3748',
    marginBottom: '16px',
  },
  text: {
    fontSize: '16px',
    color: '#4a5568',
    marginBottom: '30px',
    lineHeight: '1.6',
  },
  countdown: {
    fontSize: '18px',
    color: '#ff6b6b',
    fontWeight: 'bold',
    marginBottom: '20px',
  },
  button: {
    background: 'linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%)',
    color: 'white',
    border: 'none',
    padding: '16px 32px',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
    boxShadow: '0 4px 15px rgba(255, 107, 107, 0.3)',
    width: '100%',
    marginBottom: '30px',
  },
  instructions: {
    background: '#f7fafc',
    padding: '20px',
    borderRadius: '8px',
    textAlign: 'left',
  },
  instructionsTitle: {
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#2d3748',
    marginBottom: '12px',
    textAlign: 'center',
  },
  instructionsList: {
    fontSize: '14px',
    color: '#4a5568',
    paddingLeft: '20px',
    margin: 0,
    lineHeight: '1.8',
  },
};

