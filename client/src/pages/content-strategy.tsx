import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { useStore } from '@/store/useStore';
import { Loader2, Edit3, Save, RefreshCw, FileText, Trash } from 'lucide-react';
import type { AIReport } from '@shared/schema';

interface QuestionnaireData {
  // Business Goals & Objectives
  bigPicture: string;
  primaryGoal: string;
  successMetrics: string;
  desiredActions: string;
  pastEfforts: string;
  
  // Target Audience
  idealCustomer: string;
  painPoints: string;
  motivations: string;
  onlineBehavior: string;
  brandPerceptions: string;
  
  // Brand Voice & Personality
  brandPersona: string;
  toneOfVoice: string;
  language: string;
  visualIdentity: string;
  
  // Content Strategy
  contentPillars: string;
  valueProposition: string;
  contentFormats: string;
  salesVsValue: string;
  existingAssets: string;
  
  // Platforms & Logistics
  platformFocus: string;
  postingFrequency: string;
  budget: string;
  openToExperimenting: string;
}

const initialData: QuestionnaireData = {
  bigPicture: '',
  primaryGoal: '',
  successMetrics: '',
  desiredActions: '',
  pastEfforts: '',
  idealCustomer: '',
  painPoints: '',
  motivations: '',
  onlineBehavior: '',
  brandPerceptions: '',
  brandPersona: '',
  toneOfVoice: '',
  language: '',
  visualIdentity: '',
  contentPillars: '',
  valueProposition: '',
  contentFormats: '',
  salesVsValue: '',
  existingAssets: '',
  platformFocus: '',
  postingFrequency: '',
  budget: '',
  openToExperimenting: ''
};

export default function ContentStrategyPage() {
  const [formData, setFormData] = useState<QuestionnaireData>(initialData);
  const [generatedStrategy, setGeneratedStrategy] = useState<string>('');
  const [isEditing, setIsEditing] = useState(false);
  const [editedStrategy, setEditedStrategy] = useState<string>('');
  const [currentStrategyId, setCurrentStrategyId] = useState<string | null>(null);
  const [savedStrategies, setSavedStrategies] = useState<AIReport[]>([]);
  const [showSavedStrategies, setShowSavedStrategies] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const { currentOrganization } = useStore();

  interface StrategyResponse {
    strategy: string;
    savedStrategyId?: string;
    isDemo?: boolean;
  }

  // Load saved strategies
  const loadSavedStrategies = async () => {
    if (!currentOrganization?.id) return;
    try {
      const response = await apiRequest(`/api/content-strategies/${currentOrganization.id}`, 'GET');
      const strategies = await response.json();
      setSavedStrategies(strategies);
    } catch (error) {
      console.error('Error loading saved strategies:', error);
    }
  };

  // Load saved strategies on component mount
  React.useEffect(() => {
    if (currentOrganization?.id) {
      loadSavedStrategies();
    }
  }, [currentOrganization?.id]);

  const generateStrategyMutation = useMutation({
    mutationFn: async (data: QuestionnaireData) => {
      const dataWithOrg = { ...data, organizationId: currentOrganization?.id };
      const response = await fetch('/api/content-strategy/generate', {
        method: 'POST',
        body: JSON.stringify(dataWithOrg),
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });
      
      if (!response.ok) {
        const error = new Error('Failed to generate strategy');
        (error as Error & { response?: Response }).response = response;
        throw error;
      }
      
      return response.json();
    },
    onSuccess: (data: StrategyResponse) => {
      setGeneratedStrategy(data.strategy);
      setEditedStrategy(data.strategy);
      setCurrentStrategyId(data.savedStrategyId);
      toast({
        title: "Content Strategy Generated!",
        description: data.isDemo ? "Demo strategy generated and saved!" : "Your personalized content strategy has been generated and saved!",
      });
      loadSavedStrategies(); // Refresh the saved strategies list
    },
    onError: async (error: Error & { response?: Response }) => {
      console.error("Strategy generation error:", error);
      
      // Try to parse the response to see if we got a fallback strategy
      try {
        const response = await error.response?.json?.();
        if (response?.strategy) {
          setGeneratedStrategy(response.strategy);
          setEditedStrategy(response.strategy);
          toast({
            title: "Demo Strategy Generated",
            description: "Generated a demo strategy based on your inputs. For AI-powered optimization, check your OpenAI API access.",
          });
          return;
        }
      } catch (parseError) {
        // Continue to show error message
      }
      
      let errorMessage = "Failed to generate content strategy. Please try again.";
      
      if (error.message.includes("quota exceeded") || error.message.includes("429")) {
        errorMessage = "OpenAI API quota exceeded. Using demo strategy instead.";
      } else if (error.message.includes("401") || error.message.includes("invalid")) {
        errorMessage = "API key issue. Using demo strategy instead.";
      }
      
      toast({
        title: "Using Demo Strategy",
        description: errorMessage,
        variant: "default",
      });
    },
  });

  const updateField = (field: keyof QuestionnaireData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    generateStrategyMutation.mutate(formData);
  };

  const handleSaveEdit = async () => {
    if (!currentStrategyId) {
      setGeneratedStrategy(editedStrategy);
      setIsEditing(false);
      return;
    }

    try {
      const response = await apiRequest(`/api/content-strategies/${currentStrategyId}`, 'PUT', {
        content: editedStrategy,
        title: `Content Strategy - ${new Date().toLocaleDateString()}`
      });
      
      setGeneratedStrategy(editedStrategy);
      setIsEditing(false);
      toast({
        title: "Strategy Updated",
        description: "Your content strategy has been saved to the database.",
      });
      loadSavedStrategies();
    } catch (error) {
      console.error('Error saving strategy:', error);
      toast({
        title: "Error",
        description: "Failed to save strategy changes.",
        variant: "destructive",
      });
    }
  };

  const handleRegenerate = () => {
    generateStrategyMutation.mutate(formData);
  };

  const loadSavedStrategy = (strategy: AIReport) => {
    setGeneratedStrategy(strategy.content);
    setEditedStrategy(strategy.content);
    setCurrentStrategyId(strategy.id);
    setShowSavedStrategies(false);
    toast({
      title: "Strategy Loaded",
      description: `Loaded: ${strategy.title}`,
    });
  };

  return (
    <div className="space-y-8 p-6 bg-off-white min-h-screen">
      {/* Header */}
      <div className="text-center">
        <h1 className="font-hero text-5xl text-deep-space mb-4">
          Content Strategy Builder
        </h1>
        <p className="font-body text-lg text-gray-600">
          Answer the questions below to generate your personalized social media content strategy
        </p>
        
        {savedStrategies.length > 0 && (
          <div className="flex items-center justify-center gap-4">
            <Button 
              variant="outline" 
              onClick={() => setShowSavedStrategies(!showSavedStrategies)}
              data-testid="button-toggle-saved-strategies"
            >
              <FileText className="h-4 w-4 mr-2" />
              {showSavedStrategies ? 'Hide' : 'View'} Saved Strategies ({savedStrategies.length})
            </Button>
          </div>
        )}
      </div>

      {/* Saved Strategies */}
      {showSavedStrategies && (
        <Card className="card-humanly">
          <CardHeader>
            <CardTitle className="font-hero text-2xl text-deep-space">Saved Strategies</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {savedStrategies.map((strategy) => (
                <div key={strategy.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                  <div className="flex-1">
                    <h4 className="font-semibold text-deep-space">{strategy.title}</h4>
                    <p className="text-sm text-gray-600">
                      Created: {new Date(strategy.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => loadSavedStrategy(strategy)}
                      data-testid={`button-load-strategy-${strategy.id}`}
                    >
                      Load
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Questionnaire */}
        <Card className="card-humanly">
          <CardHeader>
            <CardTitle className="font-hero text-2xl text-deep-space">Strategy Questionnaire</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Category 1: Business Goals & Objectives */}
              <div className="space-y-4">
                <h3 className="font-hero text-xl text-electric-violet">Business Goals & Objectives</h3>
                
                <div>
                  <Label className="font-body font-semibold text-deep-space">The Big Picture</Label>
                  <p className="text-sm text-gray-600 mb-2">Tell me about your business. What do you sell, who do you serve, and what makes you unique?</p>
                  <Textarea
                    value={formData.bigPicture}
                    onChange={(e) => updateField('bigPicture', e.target.value)}
                    placeholder="Describe your business..."
                    className="min-h-[80px]"
                    data-testid="input-big-picture"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Primary Goal</Label>
                  <p className="text-sm text-gray-600 mb-2">If social media could achieve only ONE thing for your business in the next year, what would it be?</p>
                  <Textarea
                    value={formData.primaryGoal}
                    onChange={(e) => updateField('primaryGoal', e.target.value)}
                    placeholder="e.g., increase website sales by 10%, generate 50 qualified leads per month..."
                    data-testid="input-primary-goal"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Success Metrics</Label>
                  <p className="text-sm text-gray-600 mb-2">How will we know if we're successful? What specific numbers will tell us we're winning?</p>
                  <Textarea
                    value={formData.successMetrics}
                    onChange={(e) => updateField('successMetrics', e.target.value)}
                    placeholder="e.g., website clicks, email sign-ups, follower growth, engagement rate..."
                    data-testid="input-success-metrics"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Desired Actions</Label>
                  <p className="text-sm text-gray-600 mb-2">What is the most important action you want someone to take after seeing one of your posts?</p>
                  <Input
                    value={formData.desiredActions}
                    onChange={(e) => updateField('desiredActions', e.target.value)}
                    placeholder="e.g., Visit Website, Shop Now, Book a Call, Download a Guide"
                    data-testid="input-desired-actions"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Past Efforts</Label>
                  <p className="text-sm text-gray-600 mb-2">What have you tried on social media before? What worked well and what didn't?</p>
                  <Textarea
                    value={formData.pastEfforts}
                    onChange={(e) => updateField('pastEfforts', e.target.value)}
                    placeholder="Describe your past social media efforts..."
                    data-testid="input-past-efforts"
                  />
                </div>
              </div>

              <Separator />

              {/* Category 2: Target Audience */}
              <div className="space-y-4">
                <h3 className="font-hero text-xl text-electric-violet">Target Audience</h3>
                
                <div>
                  <Label className="font-body font-semibold text-deep-space">Ideal Customer</Label>
                  <p className="text-sm text-gray-600 mb-2">Describe your ideal customer as if they were a real person. Age, location, job title, hobbies, interests?</p>
                  <Textarea
                    value={formData.idealCustomer}
                    onChange={(e) => updateField('idealCustomer', e.target.value)}
                    placeholder="Describe your ideal customer..."
                    data-testid="input-ideal-customer"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Pain Points & Problems</Label>
                  <p className="text-sm text-gray-600 mb-2">What are the biggest challenges your ideal customer faces that your business helps solve?</p>
                  <Textarea
                    value={formData.painPoints}
                    onChange={(e) => updateField('painPoints', e.target.value)}
                    placeholder="List their main challenges and problems..."
                    data-testid="input-pain-points"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Motivations & Desires</Label>
                  <p className="text-sm text-gray-600 mb-2">What are their goals and aspirations? What do they ultimately want to achieve?</p>
                  <Textarea
                    value={formData.motivations}
                    onChange={(e) => updateField('motivations', e.target.value)}
                    placeholder="Describe their goals and motivations..."
                    data-testid="input-motivations"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Online Behavior</Label>
                  <p className="text-sm text-gray-600 mb-2">Where do they hang out online? What platforms and content do they engage with?</p>
                  <Textarea
                    value={formData.onlineBehavior}
                    onChange={(e) => updateField('onlineBehavior', e.target.value)}
                    placeholder="Instagram, TikTok, LinkedIn, Facebook Groups, Pinterest..."
                    data-testid="input-online-behavior"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Brand Perceptions</Label>
                  <p className="text-sm text-gray-600 mb-2">How do you want your audience to feel when they see your brand? What three words should they associate with you?</p>
                  <Input
                    value={formData.brandPerceptions}
                    onChange={(e) => updateField('brandPerceptions', e.target.value)}
                    placeholder="e.g., Trustworthy, Innovative, Friendly"
                    data-testid="input-brand-perceptions"
                  />
                </div>
              </div>

              <Separator />

              {/* Category 3: Brand Voice & Personality */}
              <div className="space-y-4">
                <h3 className="font-hero text-xl text-electric-violet">Brand Voice & Personality</h3>
                
                <div>
                  <Label className="font-body font-semibold text-deep-space">Brand Persona</Label>
                  <p className="text-sm text-gray-600 mb-2">If your brand were a person, what would their personality be?</p>
                  <Textarea
                    value={formData.brandPersona}
                    onChange={(e) => updateField('brandPersona', e.target.value)}
                    placeholder="e.g., witty friend, trusted expert, quirky innovator, warm motivator..."
                    data-testid="input-brand-persona"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Tone of Voice</Label>
                  <p className="text-sm text-gray-600 mb-2">List 3-5 adjectives that describe how your brand should sound.</p>
                  <Input
                    value={formData.toneOfVoice}
                    onChange={(e) => updateField('toneOfVoice', e.target.value)}
                    placeholder="e.g., Professional, Playful, Authoritative, Empathetic, Edgy"
                    data-testid="input-tone-of-voice"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Language</Label>
                  <p className="text-sm text-gray-600 mb-2">Specific words/phrases to use or avoid? Do you use emojis?</p>
                  <Textarea
                    value={formData.language}
                    onChange={(e) => updateField('language', e.target.value)}
                    placeholder="Language guidelines, emoji usage, words to avoid..."
                    data-testid="input-language"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Visual Identity</Label>
                  <p className="text-sm text-gray-600 mb-2">Do you have brand guidelines? What's the overall look and feel?</p>
                  <Textarea
                    value={formData.visualIdentity}
                    onChange={(e) => updateField('visualIdentity', e.target.value)}
                    placeholder="e.g., bright and modern, earthy and organic, sleek and professional..."
                    data-testid="input-visual-identity"
                  />
                </div>
              </div>

              <Separator />

              {/* Category 4: Content Strategy */}
              <div className="space-y-4">
                <h3 className="font-hero text-xl text-electric-violet">Content Strategy</h3>
                
                <div>
                  <Label className="font-body font-semibold text-deep-space">Content Pillars</Label>
                  <p className="text-sm text-gray-600 mb-2">What are the 3-5 core topics you should consistently talk about?</p>
                  <Textarea
                    value={formData.contentPillars}
                    onChange={(e) => updateField('contentPillars', e.target.value)}
                    placeholder="e.g., Industry Tips, Client Success Stories, Behind-the-Scenes, Educational Content..."
                    data-testid="input-content-pillars"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Value Proposition</Label>
                  <p className="text-sm text-gray-600 mb-2">How will your content help your audience? Educate, entertain, inspire, or inform?</p>
                  <Textarea
                    value={formData.valueProposition}
                    onChange={(e) => updateField('valueProposition', e.target.value)}
                    placeholder="Describe how your content provides value..."
                    data-testid="input-value-proposition"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Content Formats</Label>
                  <p className="text-sm text-gray-600 mb-2">What types of content are you most comfortable creating?</p>
                  <Textarea
                    value={formData.contentFormats}
                    onChange={(e) => updateField('contentFormats', e.target.value)}
                    placeholder="e.g., static images, Reels/TikToks, carousels, longer videos, blog posts..."
                    data-testid="input-content-formats"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Sales vs. Value Mix</Label>
                  <p className="text-sm text-gray-600 mb-2">What's your ideal mix of promotional vs. value-driven content?</p>
                  <Input
                    value={formData.salesVsValue}
                    onChange={(e) => updateField('salesVsValue', e.target.value)}
                    placeholder="e.g., 80% value, 20% promotion"
                    data-testid="input-sales-vs-value"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Existing Assets</Label>
                  <p className="text-sm text-gray-600 mb-2">What content do you already have that can be repurposed?</p>
                  <Textarea
                    value={formData.existingAssets}
                    onChange={(e) => updateField('existingAssets', e.target.value)}
                    placeholder="e.g., blog posts, case studies, photos, videos, presentations..."
                    data-testid="input-existing-assets"
                  />
                </div>
              </div>

              <Separator />

              {/* Category 5: Platforms & Logistics */}
              <div className="space-y-4">
                <h3 className="font-hero text-xl text-electric-violet">Platforms & Logistics</h3>
                
                <div>
                  <Label className="font-body font-semibold text-deep-space">Platform Focus</Label>
                  <p className="text-sm text-gray-600 mb-2">Which 1-2 platforms should be your primary focus?</p>
                  <Input
                    value={formData.platformFocus}
                    onChange={(e) => updateField('platformFocus', e.target.value)}
                    placeholder="e.g., Instagram and LinkedIn"
                    data-testid="input-platform-focus"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Posting Frequency</Label>
                  <p className="text-sm text-gray-600 mb-2">How often can you commit to posting on each platform per week?</p>
                  <Input
                    value={formData.postingFrequency}
                    onChange={(e) => updateField('postingFrequency', e.target.value)}
                    placeholder="e.g., Instagram: 3x/week, LinkedIn: 2x/week"
                    data-testid="input-posting-frequency"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Budget</Label>
                  <p className="text-sm text-gray-600 mb-2">Budget for social media tools, content creation, or advertising?</p>
                  <Input
                    value={formData.budget}
                    onChange={(e) => updateField('budget', e.target.value)}
                    placeholder="e.g., $500/month for tools and ads"
                    data-testid="input-budget"
                  />
                </div>

                <div>
                  <Label className="font-body font-semibold text-deep-space">Open to Experimenting</Label>
                  <p className="text-sm text-gray-600 mb-2">Are you open to experimenting and adjusting strategy over time?</p>
                  <Textarea
                    value={formData.openToExperimenting}
                    onChange={(e) => updateField('openToExperimenting', e.target.value)}
                    placeholder="Your thoughts on adapting and experimenting with the strategy..."
                    data-testid="input-open-to-experimenting"
                  />
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full hs-cta-button"
                disabled={generateStrategyMutation.isPending}
                data-testid="button-generate-strategy"
              >
                {generateStrategyMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating Strategy...
                  </>
                ) : (
                  'Generate My Content Strategy'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Generated Strategy */}
        {generatedStrategy && (
          <Card className="card-humanly">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="font-hero text-2xl text-deep-space">Your Content Strategy</CardTitle>
                <div className="flex gap-2">
                  <Button
                    onClick={() => setIsEditing(!isEditing)}
                    variant="outline"
                    size="sm"
                    data-testid="button-edit-strategy"
                  >
                    <Edit3 className="h-4 w-4 mr-2" />
                    {isEditing ? 'Cancel' : 'Edit'}
                  </Button>
                  <Button
                    onClick={handleRegenerate}
                    variant="outline"
                    size="sm"
                    disabled={generateStrategyMutation.isPending}
                    data-testid="button-regenerate-strategy"
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Regenerate
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isEditing ? (
                <div className="space-y-4">
                  <Textarea
                    value={editedStrategy}
                    onChange={(e) => setEditedStrategy(e.target.value)}
                    className="min-h-[500px] font-mono text-sm"
                    data-testid="textarea-edit-strategy"
                  />
                  <div className="flex gap-2">
                    <Button onClick={handleSaveEdit} data-testid="button-save-strategy">
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </Button>
                    <Button 
                      onClick={() => {
                        setEditedStrategy(generatedStrategy);
                        setIsEditing(false);
                      }}
                      variant="outline"
                      data-testid="button-cancel-edit"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="prose prose-lg max-w-none font-body text-deep-space" data-testid="content-generated-strategy">
                  {generatedStrategy.split('\n').map((paragraph, index) => {
                    // Handle markdown headers
                    if (paragraph.startsWith('# ')) {
                      return <h1 key={index} className="text-3xl font-hero text-electric-violet mb-6 mt-8">{paragraph.slice(2)}</h1>;
                    }
                    if (paragraph.startsWith('## ')) {
                      return <h2 key={index} className="text-2xl font-hero text-deep-space mb-4 mt-6">{paragraph.slice(3)}</h2>;
                    }
                    if (paragraph.startsWith('### ')) {
                      return <h3 key={index} className="text-xl font-body font-bold text-deep-space mb-3 mt-4">{paragraph.slice(4)}</h3>;
                    }
                    
                    // Handle bold text
                    if (paragraph.includes('**')) {
                      const parts = paragraph.split('**');
                      return (
                        <p key={index} className="mb-3 leading-relaxed">
                          {parts.map((part, i) => 
                            i % 2 === 1 ? <strong key={i} className="font-semibold text-deep-space">{part}</strong> : part
                          )}
                        </p>
                      );
                    }
                    
                    // Handle list items
                    if (paragraph.startsWith('- ') || paragraph.startsWith('→ ')) {
                      return <li key={index} className="mb-2 ml-4 list-disc">{paragraph.slice(2)}</li>;
                    }
                    
                    // Handle empty lines
                    if (paragraph.trim() === '') {
                      return <div key={index} className="mb-2"></div>;
                    }
                    
                    // Handle italic text (for the subtitle)
                    if (paragraph.startsWith('*') && paragraph.endsWith('*') && !paragraph.includes('**')) {
                      return <p key={index} className="mb-4 italic text-gray-600 leading-relaxed">{paragraph.slice(1, -1)}</p>;
                    }
                    
                    // Regular paragraphs
                    return <p key={index} className="mb-4 leading-relaxed">{paragraph}</p>;
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}