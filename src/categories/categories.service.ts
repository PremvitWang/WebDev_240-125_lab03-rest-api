import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './category.entity.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoriesRepo: Repository<Category>,
  ) {}

  create(dto: CreateCategoryDto) {
    return this.categoriesRepo.save(this.categoriesRepo.create(dto));
}

  async summary() {
    const rowa = await this.categoriesRepo
      .createQueryBuilder('category')
      .leftJoinAndSelect('category.products', 'product')
      .select('category.id', 'categoryId')
      .addSelect('category.name', 'categoryName')
      .addSelect('COUNT(product.id)', 'productCount')
      .addSelect('COALESCE(SUM(product.price * product.stock), 0)', 'totalStockValue')
      .groupBy('category.id')
      .orderBy('category.name')
      .getRawMany();

    return rowa.map(row => ({
        categoryId: row.categoryId,
        categoryName: row.categoryName,
        productCount: Number(row.productCount),
        totalStockValue: Number(row.totalStockValue),
    }));
 }
} 