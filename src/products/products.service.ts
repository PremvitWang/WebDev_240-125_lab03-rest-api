import { BadRequestException , Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../categories/category.entity.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { Product } from './product.entity.js';
import { AdjustStockDto } from './dto/adjust-stock.dto.js';



@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productsRepo: Repository<Product>,
    @InjectRepository(Category)
    private readonly categoriesRepo: Repository<Category>,
  ) {}

  async create(dto: CreateProductDto) {
    const { categoryId, ...data } = dto;
    const category = await this.findCategory(categoryId);
    return this.productsRepo.save(this.productsRepo.create({ ...data, category }));
  }

  findAll() {
    return this.productsRepo.find({ relations: { category: true } });
  }

  async findOne(id: number) {
    const product = await this.productsRepo.findOne({ where: { id }, relations: { category: true } });
    if (!product) throw new NotFoundException(`Product ${id} not found`);
    return product;
  }

  async update(id: number, dto: UpdateProductDto) {
    const product = await this.findOne(id);
    const { categoryId, ...data } = dto;
    Object.assign(product, data);
    if (categoryId !== undefined) product.category = await this.findCategory(categoryId);
    return this.productsRepo.save(product);
  }

  async remove(id: number) {
    const product = await this.productsRepo.findOneBy({ id });
    if (!product) throw new NotFoundException(`Product ${id} not found`);
    await this.productsRepo.remove(product);
    return { deleted: id };
  }

  async adjustStock(id: number, dto: AdjustStockDto) {
    const result = await this.productsRepo
      .createQueryBuilder()
      .update(Product)
      .set({ stock: () => `stock + :qty` })
      .where('id = :id AND stock + :qty >= 0', { id, qty: dto.quantity })
      .execute();

    if (result.affected === 0) {
        await this.findOne(id);
        throw new BadRequestException('Not enough stock');
    }
    return this.findOne(id);
}
  private async findCategory(id: number) {
    const category = await this.categoriesRepo.findOneBy({ id });
    if (!category) throw new NotFoundException(`Category ${id} not found`);
    return category;
  }
}