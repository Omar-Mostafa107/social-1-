import type {
  Model,
  PopulateOptions,
  ProjectionType,
  QueryOptions,
  SortOrder,
  Types,
  UpdateQuery
} from "mongoose"

type FilterType = Record<string, any>

interface FindOneParams {
  filter: FilterType
  projection?: ProjectionType<any> | null
  options?: QueryOptions | null
  populate?: PopulateOptions | (PopulateOptions | string)[]
}

interface FindByIdParams {
  id: string | Types.ObjectId
  projection?: ProjectionType<any> | null
  options?: QueryOptions | null
  populate?: PopulateOptions | (PopulateOptions | string)[]
}

interface FindManyParams {
  filter: FilterType
  projection?: ProjectionType<any> | null
  options?: QueryOptions | null
  populate?: PopulateOptions | (PopulateOptions | string)[]
  sort?: string | Record<string, SortOrder>
  limit?: number
}

interface FindOneAndUpdateParams<T> {
  filter: FilterType
  update: UpdateQuery<T>
  options?: QueryOptions | null
  populate?: PopulateOptions | (PopulateOptions | string)[]
}

interface FindByIdAndUpdateParams<T> {
  id: string | Types.ObjectId
  update: UpdateQuery<T>
  options?: QueryOptions | null
  populate?: PopulateOptions | (PopulateOptions | string)[]
}

interface PaginationParams {
  filter: FilterType
  projection?: ProjectionType<any> | null
  page?: number | string
  limit?: number | string
  sort?: string | Record<string, SortOrder>
  populate?: PopulateOptions | (PopulateOptions | string)[]
  lean?: boolean
}

interface CreateParams<T> {
  data: Partial<T>
}

interface UpdateParams<T> {
  filter: FilterType
  update: UpdateQuery<T>
  options?: QueryOptions
}

export interface PaginationMeta {
  total: number
  currPage: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

export default function createBaseRepo<T>(model: Model<T>) {
  return {
    findOne: async ({ filter, projection, options, populate }: FindOneParams) => {
      const query = model.findOne(filter, projection, options)
      if (populate) query.populate(populate as PopulateOptions)
      return await query.exec()
    },

    findById: async ({ id, projection, options, populate }: FindByIdParams) => {
      const query = model.findById(id, projection, options)
      if (populate) query.populate(populate as PopulateOptions)
      return await query.exec()
    },

    find: async ({ filter, projection, options, populate, sort, limit }: FindManyParams) => {
      const query = model.find(filter, projection, options)
      if (sort) query.sort(sort)
      if (limit) query.limit(limit)
      if (populate) query.populate(populate as PopulateOptions)
      return await query.exec()
    },

    exists: async ({ filter }: { filter: FilterType }) => {
      return await model.exists(filter)
    },

    countDocuments: async ({ filter }: { filter: FilterType }) => {
      return await model.countDocuments(filter)
    },

    findOneAndUpdate: async ({ filter, update, options, populate }: FindOneAndUpdateParams<T>) => {
      const query = model.findOneAndUpdate(filter, update, {
        returnDocument: "after",
        ...options
      })
      if (populate) query.populate(populate as PopulateOptions)
      return await query.exec()
    },

    findByIdAndUpdate: async ({ id, update, options, populate }: FindByIdAndUpdateParams<T>) => {
      const query = model.findByIdAndUpdate(id, update, {
        returnDocument: "after",
        ...options
      })
      if (populate) query.populate(populate as PopulateOptions)
      return await query.exec()
    },

    pagination: async ({
      filter,
      projection,
      page = 1,
      limit = 10,
      sort,
      populate,
      lean = false
    }: PaginationParams): Promise<{ result: any[]; meta: PaginationMeta }> => {
      const pageNum = Math.max(Number(page) || 1, 1)
      const limitNum = Math.min(Math.max(Number(limit) || 10, 1), 50)
      const skip = (pageNum - 1) * limitNum

      const query = model.find(filter, projection).skip(skip).limit(limitNum)

      if (sort) {
        query.sort(sort)
      }

      if (populate) {
        query.populate(populate as PopulateOptions)
      }

      if (lean) {
        query.lean()
      }

      const [result, totalDocs] = await Promise.all([
        query.exec(),
        model.countDocuments(filter)
      ])
      const totalPages = Math.ceil(totalDocs / limitNum)
      const hasNextPage = pageNum < totalPages
      const hasPrevPage = pageNum > 1

      return {
        result,
        meta: {
          total: totalDocs,
          currPage: pageNum,
          totalPages,
          hasNextPage,
          hasPrevPage
        }
      }
    },

    findOneAndDelete: async ({ filter }: { filter: FilterType }) => {
      return await model.findOneAndDelete(filter)
    },

    findByIdAndDelete: async ({ id }: { id: string | Types.ObjectId }) => {
      return await model.findByIdAndDelete(id)
    },

    create: async ({ data }: CreateParams<T>) => {
      return await model.create(data)
    },

    updateOne: async ({ filter, update, options }: UpdateParams<T>) => {
      return await model.updateOne(filter, update, options as never)
    },

    updateMany: async ({ filter, update, options }: UpdateParams<T>) => {
      return await model.updateMany(filter, update, options as never)
    },

    deleteOne: async ({ filter }: { filter: FilterType }) => {
      return await model.deleteOne(filter)
    },

    deleteMany: async ({ filter }: { filter: FilterType }) => {
      return await model.deleteMany(filter)
    }
  }
}
