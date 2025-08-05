import { useAccount } from 'wagmi';
import { WalletConnect } from "@/components/WalletConnect";
import { useLocation } from 'wouter';
import { useMusicPlayer } from "@/contexts/MusicPlayerContext";
import { Volume2, VolumeX, Loader2, Music, Zap } from "lucide-react";
import { useEffect, useState } from 'react';
import { useQuery } from "@tanstack/react-query";
import { SongCard } from "@/components/SongCard";

// Define the song type to match server response
interface Song {
  id: number;
  title: string;
  artist: string;
  ipfsHash: string | null;
  uploadedBy: string | null;
  createdAt: string | null;
  votes: number | null;
}

export default function Landing() {
  const { address } = useAccount();
  const [, setLocation] = useLocation();
  const { currentTrack, isPlaying, togglePlay, playTrack } = useMusicPlayer();
  const [isLoading, setIsLoading] = useState(true);
  const [aiActive, setAiActive] = useState(false);

  // Fetch recent songs directly here for better error handling
  const { data: recentSongs, error: songsError } = useQuery<Song[]>({
    queryKey: ["/api/songs/recent"],
    queryFn: async () => {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Internal-Token': 'landing-page'
        };

        if (address) {
          headers['X-Wallet-Address'] = address;
        }

        const response = await fetch("/api/songs/recent", { headers });

        if (!response.ok) {
          throw new Error(`Failed to fetch recent songs: ${response.statusText}`);
        }

        const data = await response.json();
        console.log('Recent songs loaded:', data.length, 'songs');
        
        // If we got back data but it's empty, return a default song
        if (!data || data.length === 0) {
          console.log('No songs returned from API, using fallback');
          return [{
            id: 1001,
            title: "NULL_ISLAND Beacon",
            artist: "SINet System",
            ipfsHash: null,
            uploadedBy: "system",
            createdAt: new Date().toISOString(),
            votes: 0
          }];
        }
        
        return data;
      } catch (error) {
        console.error('Error fetching recent songs:', error);
        // Return a default song during errors to prevent cascading failures
        return [{
          id: 1001,
          title: "NULL_ISLAND Beacon",
          artist: "SINet System",
          ipfsHash: null,
          uploadedBy: "system",
          createdAt: new Date().toISOString(),
          votes: 0
        }];
      }
    },
    retry: 3,
    refetchInterval: 30000,
  });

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

  // Initialize music once songs are loaded
  useEffect(() => {
    async function initializeMusic() {
      if (!recentSongs?.length || currentTrack) return;

      try {
        console.log('Initializing music with first song:', recentSongs[0]);
        // Handle any missing fields gracefully
        const track = {
          id: recentSongs[0].id,
          title: recentSongs[0].title || "Unknown Title",
          artist: recentSongs[0].artist || "Unknown Artist",
          ipfsHash: recentSongs[0].ipfsHash || ""
        };
        await playTrack(track);
      } catch (error) {
        console.error('Error initializing music:', error);
      } finally {
        setIsLoading(false);
      }
    }

    if (!address) {
      initializeMusic();
    }
  }, [recentSongs, address, currentTrack, playTrack]);

  // Function to handle playing a song from the song list
  const handlePlaySong = async (song: Song) => {
    try {
      const track = {
        id: song.id,
        title: song.title || "Unknown Title",
        artist: song.artist || "Unknown Artist",
        ipfsHash: song.ipfsHash || ""
      };
      await playTrack(track);
    } catch (error) {
      console.error('Error playing song:', error);
    }
  };

  // Don't redirect away from landing if already here
  if (address && window.location.pathname === '/') return null;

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
          <section className="flex flex-col items-center justify-center min-h-[70vh] space-y-8">
            {/* Logo with Interactive Play Button */}
            <div className="relative">
              <button 
                onClick={togglePlay}
                className="group relative transition-all duration-300 hover:scale-105 focus:outline-none rounded-full"
                disabled={isLoading || !currentTrack}
                aria-label={isPlaying ? "Pause music" : "Play music"}
              >
                <img 
                  src="/neo_token_logo_flaukowski.png" 
                  alt="Ninja Portal - Decentralized Music Platform"
                  className={`w-40 h-40 object-contain rounded-full transition-all duration-300 ${
                    isPlaying ? 'animate-pulse shadow-lg shadow-primary/20' : ''
                  }`}
                />
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <div className="bg-background/90 backdrop-blur-sm p-3 rounded-full border border-primary/20">
                    {isPlaying ? (
                      <VolumeX className="h-8 w-8 text-primary" />
                    ) : (
                      <Volume2 className="h-8 w-8 text-primary" />
                    )}
                  </div>
                </div>
              </button>
            </div>

            {/* Platform Title */}
            <div className="text-center space-y-2">
              <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                Ninja Portal
              </h1>
              <p className="text-muted-foreground text-lg">
                Decentralized Music Intelligence Network
              </p>
            </div>

            {/* Now Playing Display */}
            {isLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading music...</span>
              </div>
            ) : currentTrack ? (
              <div className="text-center space-y-2 p-4 bg-card/50 backdrop-blur-sm rounded-lg border border-border/50">
                <h2 className="text-lg font-semibold">{currentTrack.title}</h2>
                <p className="text-sm text-muted-foreground">{currentTrack.artist}</p>
                {aiActive && (
                  <div className="text-xs text-green-400 flex items-center justify-center gap-1">
                    <Zap className="h-3 w-3" />
                    AI Enhanced
                  </div>
                )}
              </div>
            ) : songsError ? (
              <div className="text-destructive text-sm p-3 bg-destructive/10 rounded-lg">
                Unable to load music. Please check your connection.
              </div>
            ) : null}

            {/* Connect Button */}
            <div className="mt-6">
              <WalletConnect />
            </div>

            {/* Platform Features */}
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 max-w-2xl mx-auto text-center">
              <div className="p-4 bg-card/30 rounded-lg border border-border/30">
                <Music className="h-6 w-6 mx-auto mb-2 text-primary" />
                <h3 className="font-semibold text-sm">Decentralized Storage</h3>
                <p className="text-xs text-muted-foreground mt-1">IPFS & Object Storage</p>
              </div>
              <div className="p-4 bg-card/30 rounded-lg border border-border/30">
                <Zap className="h-6 w-6 mx-auto mb-2 text-primary" />
                <h3 className="font-semibold text-sm">AI Intelligence</h3>
                <p className="text-xs text-muted-foreground mt-1">Smart Recommendations</p>
              </div>
              <div className="p-4 bg-card/30 rounded-lg border border-border/30">
                <Volume2 className="h-6 w-6 mx-auto mb-2 text-primary" />
                <h3 className="font-semibold text-sm">Live Streaming</h3>
                <p className="text-xs text-muted-foreground mt-1">Real-time Audio</p>
              </div>
            </div>
          </section>

          {/* Recent Tracks Section */}
          <section className="mt-12 pb-24">
            <div className="flex items-center gap-2 mb-6 justify-center">
              <Music className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-semibold">Community Feed</h2>
            </div>
            
            <div className="grid gap-3 max-w-2xl mx-auto">
              {isLoading ? (
                <div className="flex items-center justify-center p-8">
                  <Loader2 className="h-6 w-6 animate-spin mr-2" />
                  <span>Loading tracks...</span>
                </div>
              ) : recentSongs && recentSongs.length > 0 ? (
                recentSongs.slice(0, 6).map((song) => (
                  <SongCard
                    key={song.id}
                    song={{
                      ...song,
                      ipfsHash: song.ipfsHash || undefined
                    }}
                    onClick={() => handlePlaySong(song)}
                    isPlaying={currentTrack?.id === song.id}
                    variant="default"
                  />
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No tracks available</p>
                  <p className="text-sm mt-1">Connect your wallet to start exploring</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}