import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

interface QueryStatus {
  data?: unknown;
  isError: boolean;
  isFetching: boolean;
  refetch: () => unknown;
}

/**
 * Reports the initial catalog load or a failed catalog request.
 * @param props - Shared query state with any cached validated catalog.
 * @returns A single status, or null when the catalog is available.
 */
export const CatalogStatus = ({ query }: { query: QueryStatus }) => {
  if (!query.data && !query.isError) {
    return <LoadingStatus>Loading Grok Build catalog</LoadingStatus>;
  }
  if (!query.isError) return null;
  return (
    <RetryStatus busy={query.isFetching} retry={query.refetch}>
      {query.data
        ? "Couldn’t refresh the Grok Build catalog. Showing the last loaded catalog."
        : "Couldn’t load the Grok Build catalog"}
    </RetryStatus>
  );
};

/**
 * Announces an in-flight request.
 * @param props - Loading label.
 * @returns A polite status with a decorative spinner.
 */
export const LoadingStatus = ({ children }: { children: React.ReactNode }) => (
  <p
    role="status"
    className="text-muted-foreground flex items-center gap-2 text-sm"
  >
    <Spinner aria-hidden="true" />
    {children}
  </p>
);

/**
 * Displays a failed request with a retry action.
 * @param props - Notice, retry callback, and whether a retry is in flight.
 * @returns A polite status and keyboard-accessible retry button.
 */
export const RetryStatus = ({
  children,
  busy,
  retry,
}: {
  children: React.ReactNode;
  busy: boolean;
  retry: () => unknown;
}) => (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
    <p role="status" className="text-muted-foreground">
      {children}
    </p>
    <Button
      disabled={busy}
      onClick={() => void retry()}
      size="sm"
      variant="outline"
    >
      {busy ? "Retrying…" : "Retry"}
    </Button>
  </div>
);
