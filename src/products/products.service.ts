import { HttpStatus, Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';

import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PaginationDto } from '../common/dto/pagination.dto';

import { PrismaService } from '../prisma/prisma.service';
import { Product } from '../../generated/prisma/client';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    const product = await this.prisma.product.create({
      data: {
        name: createProductDto.name,
        price: createProductDto.price,
      },
    });

    return product;
  }

  async findAll(paginationDto: PaginationDto) {
    const { page, limit } = paginationDto;

    const totalPages = await this.prisma.product.count({where: { available: true }});
    const lastPage = Math.ceil(totalPages / limit);

    const products = await this.prisma.product.findMany({
      skip: (page - 1) * limit,
      take: limit,
      where: { available: true },
      orderBy: { id: 'asc' },
    });

    return {
      data: products,
      meta: {
        total: totalPages,
        page,
        lastPage,
      },
    };
  }

  async findOne(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });
    if (!product) {
      throw new RpcException({
        message: `Product with ID ${id} not found`,
        status: HttpStatus.BAD_REQUEST,
      });
    }

    return product;
  }

  async update(id: number, updateProductDto: UpdateProductDto) {
    const { id: _, ...updateData } = updateProductDto;

    await this.findOne(id);

    const updatedProduct = await this.prisma.product.update({
      where: { id },
      data: updateData,
    });

    return updatedProduct;
  }

  async remove(id: number) {
    await this.findOne(id);

    // soft delete
    const deletedProduct = await this.prisma.product.update({
      where: { id },
      data: { available: false },
    });

    return deletedProduct;

    /* return this.prisma.product.delete({
      where: { id },
    }); */
  }

  async validateProducts(ids: number[]) {
    const uniqueIds = Array.from(new Set(ids));
    
    const products = await this.prisma.product.findMany({
      where: {
        id: {
          in: uniqueIds,
        }
      }
    });

    if (products.length !== uniqueIds.length) {
      throw new RpcException({
        message: 'Some products were not found',
        status: HttpStatus.BAD_REQUEST,
      });
    }

    return products;
  }
}
