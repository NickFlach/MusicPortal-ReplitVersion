import { useAccount } from 'wagmi';
import { WalletConnect } from "@/components/WalletConnect";
import { useLocation } from 'wouter';
import { Volume2, Music, Zap } from "lucide-react";
import { useEffect, useState } from 'react';

export default function SimpleLanding() {
  const { address } = useAccount();
  const [, setLocation] = useLocation();
  const [aiActive, setAiActive] = useState(false);

  // Check if AI is active by testing the AI endpoint
  useEffect(() => {
    const checkAIStatus = async () => {
      try {
        const response = await fetch('/api/lumira/health');
        if (response.ok) {
          const data = await response.json();
          setAiActive(data.aiEnabled || false);
        }
      } catch (error) {
        console.log('AI status check failed, assuming inactive');
        setAiActive(false);
      }
    };
    
    checkAIStatus();
  }, []);

  useEffect(() => {
    if (address) {
      setLocation("/home");
    }
  }, [address, setLocation]);

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Gradient Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background/95 to-primary/5" />
      
      {/* Music Intelligence Status Badge */}
      {aiActive && (
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-full px-3 py-1 text-sm">
          <Zap className="h-3 w-3 text-green-500" />
          <span className="text-green-400">AI Active</span>
        </div>
      )}

      <div className="container mx-auto px-4 py-8 relative z-10">
        <div className="flex flex-col">
          {/* Hero Section - Simplified and Stable */}
          <section className="flex flex-col items-center justify-center min-h-[80vh] space-y-8">
            {/* Logo */}
            <div className="relative">
              <img 
                src="/neo_token_logo_flaukowski.png" 
                alt="Ninja Portal - Decentralized Music Platform"
                className="w-40 h-40 object-contain rounded-full"
              />
            </div>

            {/* Platform Title */}
            <div className="text-center space-y-4">
              <h1 className="text-5xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                Ninja Portal
              </h1>
              <p className="text-muted-foreground text-xl">
                Decentralized Music Intelligence Network
              </p>
              <div className="text-sm text-muted-foreground">
                Next-generation music platform with AI-powered features
              </div>
            </div>

            {/* Connect Button */}
            <div className="mt-8">
              <WalletConnect />
            </div>

            {/* Platform Features */}
            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto text-center">
              <div className="p-6 bg-card/40 rounded-xl border border-border/40 backdrop-blur-sm">
                <Music className="h-8 w-8 mx-auto mb-3 text-primary" />
                <h3 className="font-semibold text-base mb-2">Decentralized Storage</h3>
                <p className="text-sm text-muted-foreground">IPFS & Object Storage for secure music distribution</p>
              </div>
              <div className="p-6 bg-card/40 rounded-xl border border-border/40 backdrop-blur-sm">
                <Zap className="h-8 w-8 mx-auto mb-3 text-primary" />
                <h3 className="font-semibold text-base mb-2">AI Intelligence</h3>
                <p className="text-sm text-muted-foreground">Smart recommendations and music analysis</p>
              </div>
              <div className="p-6 bg-card/40 rounded-xl border border-border/40 backdrop-blur-sm">
                <Volume2 className="h-8 w-8 mx-auto mb-3 text-primary" />
                <h3 className="font-semibold text-base mb-2">Live Streaming</h3>
                <p className="text-sm text-muted-foreground">Real-time audio streaming and playback</p>
              </div>
            </div>

            {/* Status Information */}
            <div className="mt-8 text-center text-sm text-muted-foreground">
              <p>Platform Status: {aiActive ? 'AI Enhanced' : 'Standard Mode'}</p>
              <p className="mt-1">Connect your wallet to access the full platform</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}