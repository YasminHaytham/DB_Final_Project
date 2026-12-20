import { useEffect } from "react";

const BASE_TITLE = "Old Leaf Bookshop";

// Gives each route its own document title (screen readers announce it on navigation, tabs and history show it).
export default function usePageTitle(title) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} | ${BASE_TITLE}` : BASE_TITLE;
    return () => { document.title = previous; };
  }, [title]);
}
