import { useMutation, useQueryClient } from '@tanstack/react-query'
import { buyListing } from '@/common/api/purchaseAnalysis'
import { annulationAcquisition } from '@/common/hooks/useJeLAi'
import { formaterEuros } from '@/common/lib/formats'
import { invaliderApresEnvie, invaliderApresPossession } from '@/common/lib/invalidations'
import { useToast } from '@/common/lib/toast'
import type { PurchaseAnalysisDto } from '@/common/types/purchaseAnalysis'

/** "Je l'ai acheté" on an analysed lot: one press adds it, one "Annuler" takes it all back. */
export function useBuyListing(analysis: PurchaseAnalysisDto) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const purchase = useMutation({
    mutationFn: () => buyListing(analysis.id),
    onSuccess: (copies) =>
      toast(
        `${copies.length} ${copies.length > 1 ? 'tomes' : 'tome'} dans ta collection pour ${formaterEuros(analysis.totalRealCost)}`,
        annulationAcquisition(copies, queryClient, toast, () => purchase.reset()),
      ),
    onError: (error) => toast(`Impossible de les ajouter : ${error.message}`),
    onSettled: () => {
      invaliderApresPossession(queryClient)
      invaliderApresEnvie(queryClient)
    },
  })
  return purchase
}
