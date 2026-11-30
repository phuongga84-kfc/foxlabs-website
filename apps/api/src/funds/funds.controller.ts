import { BadRequestException, Body, Controller, DefaultValuePipe, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateFundDto, CreateRoundDto, CreateTransactionDto, DeleteTransactionDto, UpdatePaymentDto, UpdateTransactionDto } from './funds.dto';
import { FundsService } from './funds.service';

@UseGuards(JwtAuthGuard)
@Controller()
export class FundsController {
  constructor(private service: FundsService) {}

  @Get('classes/:classId/funds') list(@Param('classId') classId: string, @CurrentUser() user: any) {
    return this.service.list(classId, user);
  }

  @Post('classes/:classId/funds') create(@Param('classId') classId: string, @Body() body: CreateFundDto, @CurrentUser() user: any) {
    return this.service.create(classId, body.name, user);
  }

  @Delete('funds/:fundId') remove(@Param('fundId') fundId: string, @CurrentUser() user: any) {
    return this.service.remove(fundId, user);
  }

  @Get('funds/:fundId/transactions') transactions(
    @Param('fundId') fundId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('sortBy') sortBy: string,
    @Query('direction') direction: string,
    @CurrentUser() user: any,
  ) {
    if (direction && !['asc', 'desc'].includes(direction)) throw new BadRequestException('Thứ tự sắp xếp không hợp lệ.');
    return this.service.listTransactions(fundId, user, { from, to, sortBy, direction });
  }

  @Post('funds/:fundId/transactions') createTransaction(@Param('fundId') fundId: string, @Body() body: CreateTransactionDto, @CurrentUser() user: any) {
    return this.service.createTransaction(fundId, body, user);
  }

  @Get('funds/:fundId/transactions/history') transactionHistory(
    @Param('fundId') fundId: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @CurrentUser() user: any,
  ) {
    return this.service.listTransactionHistory(fundId, user, page);
  }

  @Patch('funds/:fundId/transactions/:transactionId') updateTransaction(
    @Param('fundId') fundId: string, @Param('transactionId') transactionId: string,
    @Body() body: UpdateTransactionDto, @CurrentUser() user: any,
  ) {
    return this.service.updateTransaction(fundId, transactionId, body, user);
  }

  @Delete('funds/:fundId/transactions/:transactionId') deleteTransaction(
    @Param('fundId') fundId: string, @Param('transactionId') transactionId: string,
    @Body() body: DeleteTransactionDto, @CurrentUser() user: any,
  ) {
    return this.service.deleteTransaction(fundId, transactionId, body.revision, user);
  }

  @Get('funds/:fundId/rounds') rounds(@Param('fundId') fundId: string, @CurrentUser() user: any): Promise<any[]> {
    return this.service.listRounds(fundId, user);
  }

  @Post('funds/:fundId/rounds') createRound(@Param('fundId') fundId: string, @Body() body: CreateRoundDto, @CurrentUser() user: any) {
    return this.service.createRound(fundId, body, user);
  }

  @Post('funds/:fundId/rounds/:roundId/payments/:paymentId') setPayment(
    @Param('fundId') fundId: string,
    @Param('roundId') roundId: string,
    @Param('paymentId') paymentId: string,
    @Body() body: UpdatePaymentDto,
    @CurrentUser() user: any,
  ) {
    return this.service.setPayment(fundId, roundId, paymentId, body.paid, user);
  }

  @Get('funds/:fundId/dashboard') dashboard(@Param('fundId') fundId: string, @CurrentUser() user: any) {
    return this.service.dashboard(fundId, user);
  }

  @Get('funds/:fundId/export') async exportWorkbook(
    @Param('fundId') fundId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('sortBy') sortBy: string,
    @Query('direction') direction: string,
    @CurrentUser() user: any,
    @Res() response: Response,
  ) {
    if (direction && !['asc', 'desc'].includes(direction)) throw new BadRequestException('Thứ tự sắp xếp không hợp lệ.');
    const data = await this.service.exportWorkbook(fundId, user, { from, to, sortBy, direction });
    response.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    response.setHeader('Content-Disposition', `attachment; filename="foxlabs-quy-${fundId}.xlsx"`);
    response.send(Buffer.from(data as any));
  }
}
