import { useQuery } from "@tanstack/react-query";
import { publicApi } from "@/lib/publicApi";

export interface Carrera {
  id: string;
  _id?: string;
  nombre: string;
  nivel: string;
  is_active: boolean;
}

export const useCarreras = (nivel?: string) => {
  const { data: carreras = [], isLoading: loading, error } = useQuery({
    queryKey: ["carreras", nivel || "all"],
    queryFn: async () => {
      const data = await publicApi.getCarreras(nivel);
      return data as Carrera[];
    },
    staleTime: 1000 * 60 * 10, // 10 min
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  });

  return { carreras, loading, error };
};
