import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export function MediaPreview({ mediaAssetIds, coverPhoto }: { mediaAssetIds: (string | null)[], coverPhoto?: string | null }) {
  // Filter out null/undefined values
  const validIds = (mediaAssetIds || []).filter((id): id is string => !!id);

  const { data: mediaAssets, error } = useQuery({
    queryKey: ['/api/media/asset', validIds],
    queryFn: async () => {
      if (!validIds.length) return [];
      const promises = validIds.map(async (id) => {
        try {
          const response = await apiRequest(`/api/media/asset/${id}`, 'GET', {});
          const data = await response.json();
          return data;
        } catch (error) {
          console.error(`Failed to fetch media asset ${id}:`, error);
          return null;
        }
      });
      const results = await Promise.all(promises);
      return results.filter(result => result !== null);
    },
    enabled: validIds.length > 0,
  });

  // Use cover photo as primary thumbnail if available (check this first!)
  if (coverPhoto) {
    return (
      <div className="w-full h-40 rounded-md mb-3 overflow-hidden bg-gray-100">
        <img
          src={coverPhoto}
          alt="Cover Photo"
          className="w-full h-full object-cover"
          onError={(e) => {
            console.error('Cover photo failed to load:', coverPhoto);
            e.currentTarget.style.display = 'none';
          }}
        />
      </div>
    );
  }

  if (error) {
    console.error('MediaPreview error:', error);
    return (
      <div className="w-full h-40 rounded-md mb-3 overflow-hidden bg-red-50 flex items-center justify-center">
        <span className="text-red-500 text-sm">Failed to load media</span>
      </div>
    );
  }

  if (!mediaAssets || !mediaAssets.length) {
    return (
      <div className="w-full h-40 rounded-md mb-3 overflow-hidden bg-gray-100 flex items-center justify-center">
        <span className="text-gray-500 text-sm">No media</span>
      </div>
    );
  }

  const firstAsset = mediaAssets[0];

  if (!firstAsset || !firstAsset.mimeType) {
    return (
      <div className="w-full h-40 rounded-md mb-3 overflow-hidden bg-yellow-50 flex items-center justify-center">
        <span className="text-yellow-600 text-sm">Invalid media data</span>
      </div>
    );
  }

  return (
    <div className="w-full h-40 rounded-md mb-3 overflow-hidden bg-gray-100">
      {firstAsset.mimeType.startsWith('image/') ? (
        <img
          src={firstAsset.thumbnailUrl || firstAsset.url}
          alt={firstAsset.originalName || 'Media'}
          className="w-full h-full object-cover"
          onError={(e) => {
            console.error('Image failed to load:', firstAsset);
            e.currentTarget.style.display = 'none';
          }}
        />
      ) : firstAsset.mimeType.startsWith('video/') ? (
        <div className="w-full h-full bg-black rounded-md flex items-center justify-center relative">
          {firstAsset.thumbnailUrl ? (
            <>
              <img
                src={firstAsset.thumbnailUrl}
                alt={firstAsset.originalName || 'Video'}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-white bg-opacity-90 flex items-center justify-center">
                  <span className="text-xl">▶️</span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center text-white">
              <div className="w-12 h-12 rounded-full bg-white bg-opacity-20 flex items-center justify-center mx-auto mb-2">
                <span className="text-xl">🎥</span>
              </div>
              <span className="text-sm">Video</span>
            </div>
          )}
        </div>
      ) : (
        <div className="w-full h-full bg-gray-100 rounded-md flex items-center justify-center">
          <div className="text-center text-gray-500">
            <span className="text-2xl">📎</span>
            <div className="text-xs mt-1">File</div>
          </div>
        </div>
      )}
    </div>
  );
}
