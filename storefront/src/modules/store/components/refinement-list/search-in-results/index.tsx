import SearchBar from "@/modules/layout/components/search-bar"

/**
 * Câmpul de căutare din panoul de filtre al magazinului. Trimite la pagina globală
 * `/search` (task 25, Faza B) — `listName` e păstrat doar pentru compatibilitatea
 * apelanților, nu mai restrânge căutarea la o listă anume.
 */
const SearchInResults = ({ listName }: { listName?: string }) => {
  return (
    <div className="p-2">
      <SearchBar variant="panel" />
    </div>
  )
}

export default SearchInResults
