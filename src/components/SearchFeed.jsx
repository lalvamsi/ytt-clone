import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import VideoCard from "./VideoCard";
import Shimmer from "./Shimmer";

export default function SearchFeed() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageToken, setPageToken] = useState("");
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const { searchTerm } = useParams();

  const videosRef = useRef(videos);
  const sentinelRef = useRef(null);

  useEffect(() => {
    videosRef.current = videos;
  }, [videos]);

  async function fetchSearchResults(term, token = "") {
    if (!term) return;
    const isInitial = !token && videosRef.current.length === 0;
    try {
      if (isInitial) setLoading(true);
      else setIsFetchingMore(true);

      const pageParam = token ? `&pageToken=${token}` : "";
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${term}&maxResults=12&type=video${pageParam}&key=${import.meta.env.VITE_RAPID_API_KEY}`
      );

      const data = await response.json();
      if (!data || !data.items) return;

      const formattedVideos = data.items.map((item) => ({
        id: item.id.videoId,
        title: item.snippet.title,
        channel: item.snippet.channelTitle,
        thumbnail: item.snippet.thumbnails.high.url,
      }));

      setVideos((prev) => (token ? [...prev, ...formattedVideos] : formattedVideos));
      setPageToken(data.nextPageToken || "");
    } catch (error) {
      console.error("Search API Error:", error);
    } finally {
      setLoading(false);
      setIsFetchingMore(false);
    }
  }

  useEffect(() => {
    setVideos([]);
    setPageToken("");
    if (searchTerm) fetchSearchResults(searchTerm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  useEffect(() => {
    if (!sentinelRef.current) return;

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !loading && !isFetchingMore && pageToken) {
            fetchSearchResults(searchTerm, pageToken);
          }
        });
      },
      { root: null, rootMargin: "500px", threshold: 0 }
    );

    obs.observe(sentinelRef.current);
    return () => obs.disconnect();
  }, [loading, isFetchingMore, pageToken, searchTerm]);

  return (
    <>
      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {loading && videos.length === 0
          ? Array.from({ length: 12 }).map((_, i) => <Shimmer key={i} />)
          : videos.map((v) => <VideoCard key={v.id} video={v} />)}

        {isFetchingMore && (
          <div className="col-span-full flex justify-center py-6">
            <div className="text-white">Loading more...</div>
          </div>
        )}
      </div>

      <div ref={sentinelRef} className="h-1 w-full" />
    </>
  );
}


