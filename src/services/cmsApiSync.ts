import { adminApi } from "./apiClient";
import { newsApi } from "./newsApi";
import { reconcileEntityId } from "../store/cmsSlice";
import { pushToast } from "../store/uiSlice";
import type { AppDispatch, RootState } from "../store/store";
import { extractErrorMessage } from "../utils/errorUtils";

const SKIP_SYNC_ACTIONS = new Set([
  "cms/incrementArticleViews",
  "cms/hydratePublicCmsData",
  "cms/hydrateAdminCmsData",
  "cms/reconcileEntityId",
  "cms/addMediaMeta",
]);

/**
 * Persists CMS Redux mutations to the live backend REST API.
 */
export function syncCmsActionToBackend(
  action: { type: string; payload?: unknown },
  state: RootState,
  dispatch?: AppDispatch,
): void {
  if (SKIP_SYNC_ACTIONS.has(action.type)) {
    return;
  }

  const run = async () => {
    switch (action.type) {
      case "cms/createArticle": {
        const temp = action.payload as { id: string };
        const { article } = await adminApi.createArticle(action.payload as never);
        if (dispatch && article.id !== temp.id) {
          dispatch(reconcileEntityId({ kind: "article", tempId: temp.id, record: article }));
        }
        break;
      }
      case "cms/updateArticle": {
        const article = action.payload as { id: string };
        await adminApi.updateArticle(article.id, article as never);
        break;
      }
      case "cms/deleteArticle": {
        await adminApi.deleteArticle(String(action.payload));
        break;
      }
      case "cms/setArticleStatus": {
        const { id, status } = action.payload as {
          id: string;
          status: "published" | "draft" | "unpublished";
        };
        await adminApi.updateArticleStatus(id, status);
        break;
      }
      case "cms/updateArticleSeo": {
        const { id, seoTitle, seoDescription, ogImage, ogImageAlt } =
          action.payload as {
            id: string;
            seoTitle: string;
            seoDescription: string;
            ogImage?: string;
            ogImageAlt?: string;
          };
        await adminApi.updateArticle(id, {
          seoTitle,
          seoDescription,
          ogImage,
          ogImageAlt,
        });
        break;
      }
      case "cms/createCategory": {
        const temp = action.payload as { id: string };
        const { category } = await adminApi.createCategory(action.payload as never);
        if (dispatch && category.id !== temp.id) {
          dispatch(reconcileEntityId({ kind: "category", tempId: temp.id, record: category }));
        }
        break;
      }
      case "cms/updateCategory": {
        const { category } = action.payload as { category: { id: string } };
        await adminApi.updateCategory(category.id, category as never);
        break;
      }
      case "cms/toggleCategoryActive": {
        const id = String(action.payload);
        const cat = state.cms.categories.find((c) => c.id === id);
        if (cat) {
          await adminApi.updateCategory(id, { isActive: cat.isActive });
        }
        break;
      }
      case "cms/deleteCategory": {
        const { id, reassignToSlug } = action.payload as {
          id: string;
          reassignToSlug?: string;
        };
        await adminApi.deleteCategory(id, reassignToSlug);
        break;
      }
      case "cms/createVideo": {
        const temp = action.payload as { id: string };
        const { video } = await adminApi.createVideo(action.payload as never);
        if (dispatch && video.id !== temp.id) {
          dispatch(reconcileEntityId({ kind: "video", tempId: temp.id, record: video }));
        }
        break;
      }
      case "cms/updateVideo": {
        const video = action.payload as { id: string };
        await adminApi.updateVideo(video.id, video as never);
        break;
      }
      case "cms/toggleVideoPublish": {
        const id = String(action.payload);
        const video = state.cms.videos.find((v) => v.id === id);
        if (video) {
          await adminApi.updateVideo(id, { isPublished: video.isPublished });
        }
        break;
      }
      case "cms/deleteVideo": {
        await adminApi.deleteVideo(String(action.payload));
        break;
      }
      case "cms/createAuthor": {
        const temp = action.payload as { id: string };
        const { author } = await adminApi.createAuthor(action.payload as never);
        if (dispatch && author.id !== temp.id) {
          dispatch(reconcileEntityId({ kind: "author", tempId: temp.id, record: author }));
        }
        break;
      }
      case "cms/updateAuthor": {
        const author = action.payload as { id: string };
        await adminApi.updateAuthor(author.id, author as never);
        break;
      }
      case "cms/deleteAuthor": {
        await adminApi.deleteAuthor(String(action.payload));
        break;
      }
      case "cms/updateMediaAlt": {
        const { id, altText } = action.payload as {
          id: string;
          altText: string;
        };
        await adminApi.updateMediaAlt(id, altText);
        break;
      }
      case "cms/deleteMediaMeta": {
        await adminApi.deleteMedia(String(action.payload));
        break;
      }
      case "cms/updateSettings": {
        await adminApi.updateSettings(action.payload as never);
        break;
      }
      case "cms/updateProfile": {
        await adminApi.updateProfile(action.payload as never);
        break;
      }
      case "cms/importBackupBundle": {
        await adminApi.importBackup(action.payload as never);
        break;
      }
      default:
        break;
    }
  };

  run()
    .then(() => {
      if (dispatch) {
        dispatch(
          newsApi.util.invalidateTags(["News", "Category", "Article", "Videos"]),
        );
      }
    })
    .catch((err) => {
    console.error(`[CMS API Sync] Failed for ${action.type}:`, err);
    if (dispatch) {
      dispatch(
        pushToast({
          type: 'error',
          message: extractErrorMessage(err, 'सर्भरमा डाटा सुरक्षित गर्न सकिएन।'),
        })
      );
    }
  });
}
