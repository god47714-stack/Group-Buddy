import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useActivityLogs(filters?: { actionType?: string; search?: string }) {
  return useQuery({
    queryKey: ["activity-logs", filters],
    queryFn: async () => {
      let query = supabase
        .from("activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (filters?.actionType && filters.actionType !== "all") {
        query = query.eq("action_type", filters.actionType as any);
      }
      if (filters?.search) {
        query = query.or(`username.ilike.%${filters.search}%,details.ilike.%${filters.search}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    refetchInterval: 10000,
  });
}

export function useBotSettings() {
  return useQuery({
    queryKey: ["bot-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bot_settings")
        .select("*")
        .limit(10);
      if (error) throw error;
      return data;
    },
    refetchInterval: 15000,
  });
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const { data: todayLogs } = await supabase
        .from("activity_logs")
        .select("action_type")
        .gte("created_at", today.toISOString());

      const { data: settings } = await supabase
        .from("bot_settings")
        .select("chat_id");

      const deletedToday = todayLogs?.filter(
        (l) => l.action_type === "link_deleted" || l.action_type === "content_filtered"
      ).length || 0;

      const bannedToday = todayLogs?.filter(
        (l) => l.action_type === "user_banned"
      ).length || 0;

      return {
        deletedToday,
        bannedToday,
        activeGroups: settings?.length || 0,
        totalActionsToday: todayLogs?.length || 0,
      };
    },
    refetchInterval: 10000,
  });
}
