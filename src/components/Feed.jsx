import { useEffect, useState, useRef } from "react";
import VideoCard from "./VideoCard";
import Shimmer from "./Shimmer";

export default function Feed() {
	const [videos, setVideos] = useState([]);
	const [loading, setLoading] = useState(true);
	const [pageToken, setPageToken] = useState("");
	const [isFetchingMore, setIsFetchingMore] = useState(false);

	const videosRef = useRef(videos);
	const sentinelRef = useRef(null);

	useEffect(() => {
		videosRef.current = videos;
	}, [videos]);

	async function fetchVideos(token = "") {
		const isInitial = !token && videosRef.current.length === 0;
		try {
			if (isInitial) setLoading(true);
			else setIsFetchingMore(true);

			const pageParam = token ? `&pageToken=${token}` : "";
			const response = await fetch(
				`https://www.googleapis.com/youtube/v3/videos?part=snippet&chart=mostPopular&regionCode=US&maxResults=30${pageParam}&key=${import.meta.env.VITE_RAPID_API_KEY}`
			);
			const data = await response.json();
			if (!data || !data.items) return;

			const formattedVideos = data.items.map((video) => ({
				id: video.id,
				title: video.snippet.title,
				channel: video.snippet.channelTitle,
				thumbnail: video.snippet.thumbnails.high.url,
			}));

			setVideos((prev) => (token ? [...prev, ...formattedVideos] : formattedVideos));
			setPageToken(data.nextPageToken || "");
		} catch (error) {
			console.error("API Error:", error);
		} finally {
			setLoading(false);
			setIsFetchingMore(false);
		}
	}

	useEffect(() => {
		fetchVideos();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		if (!sentinelRef.current) return;

		const obs = new IntersectionObserver(
			(entries) => {
				entries.forEach((entry) => {
					if (entry.isIntersecting && !loading && !isFetchingMore && pageToken) {
						fetchVideos(pageToken);
					}
				});
			},
			{ root: null, rootMargin: "500px", threshold: 0 }
		);

		obs.observe(sentinelRef.current);
		return () => obs.disconnect();
		// dependencies intentionally include only values read inside callback via refs/state
	}, [loading, isFetchingMore, pageToken]);

	return (
		<>
			<div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
				{loading && videos.length === 0
					? Array.from({ length: 12 }).map((_, i) => <Shimmer key={i} />)
					: videos.map((video) => <VideoCard key={video.id} video={video} />)}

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
