import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { motion } from 'motion/react';

export default function WelcomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    } else {
      setTimeout(() => setShowContent(true), 500);
    }
  }, [user, navigate]);

  if (!showContent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-background px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center max-w-4xl mx-auto"
      >
        {/* Brand Image */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="flex justify-center mb-6"
        >
          <div className="w-32 h-32 rounded-full overflow-hidden shadow-2xl ring-4 ring-primary/20">
            <img 
              src="https://miaoda-conversation-file.s3cdn.medo.dev/user-978bl67z9u68/conv-978gse9qsmps/20260126/file-9790nj10fv9c.jpg" 
              alt="Siddhinath Chakraborty - Founder" 
              className="w-full h-full object-cover"
            />
          </div>
        </motion.div>

        {/* Main Title */}
        <motion.h1
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-5xl xl:text-7xl font-bold mb-4 celebration-glow"
        >
          <span className="gradient-text">Welcome to SIDDHIVERSE</span>
        </motion.h1>

        {/* Tagline */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-xl xl:text-2xl text-muted-foreground mb-8"
        >
          ✨ Study Smart. Think Deep. Win Exams. ✨
        </motion.p>

        {/* Description */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="text-base xl:text-lg text-foreground/80 mb-12 max-w-2xl mx-auto"
        >
          Your AI-powered personal mentor, motivator, and intelligent tutor for Indian college
          examinations and competitive tests. Experience the future of exam preparation.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="flex flex-col sm:flex-row gap-4 justify-center"
        >
          <Button
            size="lg"
            className="text-lg px-8 py-6"
            onClick={() => navigate('/register')}
          >
            Get Started 🚀
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="text-lg px-8 py-6"
            onClick={() => navigate('/login')}
          >
            Sign In
          </Button>
        </motion.div>

        {/* Features */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 text-left"
        >
          <div className="p-6 rounded-lg bg-card border border-border">
            <div className="text-3xl mb-3">🧠</div>
            <h3 className="font-semibold mb-2">AI-Powered Learning</h3>
            <p className="text-sm text-muted-foreground">
              Generate questions, get instant answers, and receive personalized study plans
            </p>
          </div>
          <div className="p-6 rounded-lg bg-card border border-border">
            <div className="text-3xl mb-3">🌐</div>
            <h3 className="font-semibold mb-2">Multilingual Support</h3>
            <p className="text-sm text-muted-foreground">
              Study in English, Bengali, or Hindi - switch anytime
            </p>
          </div>
          <div className="p-6 rounded-lg bg-card border border-border">
            <div className="text-3xl mb-3">📈</div>
            <h3 className="font-semibold mb-2">Track Progress</h3>
            <p className="text-sm text-muted-foreground">
              Monitor your exam readiness with detailed analytics and achievements
            </p>
          </div>
        </motion.div>

        {/* Footer - Removed for regular users */}
      </motion.div>
    </div>
  );
}
