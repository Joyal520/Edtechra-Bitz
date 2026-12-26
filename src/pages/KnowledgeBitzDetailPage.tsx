import React from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { getKnowledgeBitzFactById } from '@/data/knowledgeBitzCollection';
import { useSavedKnowledgeBitz } from '@/hooks/useSavedKnowledgeBitz';
import { KnowledgeBitzDetailView } from '@/components/Explore/KnowledgeBitz';

export const KnowledgeBitzDetailPage: React.FC = () => {
  const { factId } = useParams<{ factId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isSaved, toggleSave } = useSavedKnowledgeBitz();

  const fact = getKnowledgeBitzFactById(factId);
  const returnTo = (location.state as { returnTo?: string } | null)?.returnTo;

  const handleBack = () => {
    if (returnTo) {
      navigate(returnTo);
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/explore');
    }
  };

  if (!fact) {
    return (
      <div className="min-h-[70vh] w-full bg-[#020817] text-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-sky-400/25 bg-[#081B35] p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300">
            <Compass className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-black text-white">Fact not found</h1>
          <p className="text-sm text-slate-300">
            This Knowledge Bitz fact could not be found. Browse all 100 facts in Explore.
          </p>
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#1677FF] hover:bg-[#2D8CFF] text-white text-sm font-black px-5 py-2.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Explore</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#F4F8FD] text-[#0F233A] md:bg-[#020817] md:text-[#F8FAFC] pt-0 sm:pt-4 pb-24 sm:pb-10 px-0 sm:px-4">
      <KnowledgeBitzDetailView
        fact={fact}
        isSaved={isSaved(fact.id)}
        onToggleSave={(id, catId) => {
          toggleSave(id, catId);
        }}
        onBack={handleBack}
        onSelectFact={(nextId) => {
          navigate(`/explore/knowledge-bitz/${nextId}`, {
            state: { returnTo: returnTo || '/explore' }
          });
        }}
        onSelectCategory={(categoryId) => {
          navigate(`/explore?kbCategory=${encodeURIComponent(categoryId)}&kbView=all`);
        }}
      />
    </div>
  );
};
