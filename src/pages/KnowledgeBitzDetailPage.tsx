import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Compass, Loader2 } from 'lucide-react';
import { KnowledgeBitzFact } from '@/data/knowledgeBitzTypes';
import { getKnowledgeBitzFactById } from '@/data/knowledgeBitzCollection';
import { fetchR2FactById } from '@/services/knowledgeBitzR2Client';
import { useSavedKnowledgeBitz } from '@/hooks/useSavedKnowledgeBitz';
import { useKnowledgeBitzProgress } from '@/hooks/useKnowledgeBitzProgress';
import { KnowledgeBitzDetailView } from '@/components/Explore/KnowledgeBitz';

export const KnowledgeBitzDetailPage: React.FC = () => {
  const { factId } = useParams<{ factId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isSaved, toggleSave } = useSavedKnowledgeBitz();
  const { markAsRead } = useKnowledgeBitzProgress();

  const localInitial = getKnowledgeBitzFactById(factId) || null;
  const [fact, setFact] = useState<KnowledgeBitzFact | null>(localInitial);
  const [isLoading, setIsLoading] = useState<boolean>(!localInitial && Boolean(factId));

  const returnTo = (location.state as { returnTo?: string } | null)?.returnTo;

  useEffect(() => {
    let active = true;
    if (!factId) {
      setFact(null);
      setIsLoading(false);
      return;
    }

    const syncLocal = getKnowledgeBitzFactById(factId);
    if (syncLocal) {
      setFact(syncLocal);
      setIsLoading(false);
      markAsRead(syncLocal.id);
      return;
    }

    setIsLoading(true);
    fetchR2FactById(factId)
      .then((found) => {
        if (!active) return;
        setFact(found);
        if (found) markAsRead(found.id);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [factId, markAsRead]);

  const handleBack = () => {
    if (returnTo) {
      navigate(returnTo);
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/explore');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[70vh] w-full bg-white text-[#0F233A] flex flex-col items-center justify-center p-6 gap-3">
        <Loader2 className="w-8 h-8 text-[#0B6EF6] animate-spin" />
        <p className="text-sm font-bold text-[#526581]">Loading topic…</p>
      </div>
    );
  }

  if (!fact) {
    return (
      <div className="min-h-[70vh] w-full bg-white sm:bg-[#F4F8FD] text-[#0F233A] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EBF4FF] border border-[#C9E0FF] flex items-center justify-center text-[#0B6EF6]">
            <Compass className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-black text-[#0F233A]">Fact not found</h1>
          <p className="text-sm text-[#526581]">
            This Knowledge Bitz fact could not be found. Browse all topics in Explore.
          </p>
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#0B6EF6] hover:bg-[#095ED4] text-white text-sm font-black px-5 py-2.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Explore</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-white text-[#0F233A] sm:bg-[#F4F8FD] pt-0 sm:pt-6 pb-0 sm:pb-12 px-0 sm:px-4">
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
