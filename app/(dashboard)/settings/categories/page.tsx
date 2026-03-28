import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Empty } from '@/components/ui/empty'
import { Plus, FolderTree } from 'lucide-react'
import { CategoryActions } from '@/components/settings/category-actions'
import { CategoryDialog } from '@/components/settings/category-dialog'

async function getCategories() {
  const supabase = await createClient()
  
  const { data } = await supabase
    .from('categories')
    .select('*')
    .order('name')

  return data || []
}

export default async function CategoriesSettingsPage() {
  const categories = await getCategories()

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
          <p className="text-muted-foreground">Organize products into categories</p>
        </div>
        <CategoryDialog>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Category
          </Button>
        </CategoryDialog>
      </div>

      {categories.length === 0 ? (
        <Empty>
          <Empty.Icon icon={FolderTree} />
          <Empty.Title>No categories</Empty.Title>
          <Empty.Description>
            Create categories to organize your products.
          </Empty.Description>
          <Empty.Actions>
            <CategoryDialog>
              <Button>Add Category</Button>
            </CategoryDialog>
          </Empty.Actions>
        </Empty>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((category) => (
                <TableRow key={category.id}>
                  <TableCell className="font-medium">{category.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {category.description || '-'}
                  </TableCell>
                  <TableCell>
                    <CategoryActions category={category} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
