/**
 * React Query хуки для операций с категориями
 *
 * Предоставляет хуки для создания, удаления категорий,
 * управления overwrites и перемещения каналов.
 *
 * @module hooks/useCategories
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createCategoryApi,
  deleteCategoryApi,
  fetchCategoryOverwrites,
  upsertCategoryOverwriteApi,
  deleteCategoryOverwriteApi,
  moveChannelApi,
  reorderCategoryApi,
  renameCategoryApi,
} from "@/api/category.api";

/**
 * Хук создания категории.
 *
 * После успешного создания инвалидирует кэш деталей сервера.
 *
 * @param serverId - Идентификатор сервера
 */
export function useCreateCategory(serverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => createCategoryApi(serverId, name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["server", serverId] });
    },
  });
}

/**
 * Хук удаления категории.
 *
 * После успешного удаления инвалидирует кэш деталей сервера.
 *
 * @param serverId - Идентификатор сервера
 */
export function useDeleteCategory(serverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (categoryId: string) => deleteCategoryApi(categoryId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["server", serverId] });
    },
  });
}

/**
 * Хук получения overwrites категории.
 *
 * @param categoryId - Идентификатор категории
 */
export function useCategoryOverwrites(categoryId: string) {
  return useQuery({
    queryKey: ["category-overwrites", categoryId],
    queryFn: async () => {
      const res = await fetchCategoryOverwrites(categoryId);
      return res.data;
    },
    enabled: !!categoryId,
    staleTime: 30_000,
  });
}

/**
 * Хук upsert переопределения прав для категории.
 *
 * @param categoryId - Идентификатор категории
 */
export function useUpsertCategoryOverwrite(categoryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      subjectId: string;
      subjectType: "ROLE" | "MEMBER";
      allow: string;
      deny: string;
    }) => upsertCategoryOverwriteApi(categoryId, body),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["category-overwrites", categoryId],
      });
    },
  });
}

/**
 * Хук удаления переопределения прав для категории.
 *
 * @param categoryId - Идентификатор категории
 */
export function useDeleteCategoryOverwrite(categoryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (subjectId: string) =>
      deleteCategoryOverwriteApi(categoryId, subjectId),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["category-overwrites", categoryId],
      });
    },
  });
}

/**
 * Хук перемещения канала.
 *
 * После успешного перемещения инвалидирует кэш деталей сервера.
 *
 * @param serverId - Идентификатор сервера
 */
export function useMoveChannel(serverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: {
      channelId: string;
      categoryId: string | null;
      position: number;
    }) => moveChannelApi(args.channelId, args.categoryId, args.position),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["server", serverId] });
    },
  });
}

/**
 * Хук изменения позиции категории.
 *
 * @param serverId - Идентификатор сервера
 */
export function useReorderCategory(serverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { categoryId: string; position: number }) =>
      reorderCategoryApi(args.categoryId, args.position),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["server", serverId] });
    },
  });
}

/**
 * Хук для переименования категории.
 */
export function useRenameCategory(serverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { categoryId: string; name: string }) =>
      renameCategoryApi(args.categoryId, args.name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["server", serverId] });
    },
  });
}
