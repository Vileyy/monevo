import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RecurringService } from './recurring.service';
import { CreateRecurringRuleDto } from './dto/create-recurring-rule.dto';
import { UpdateRecurringRuleDto } from './dto/update-recurring-rule.dto';

@ApiTags('recurring')
@ApiBearerAuth()
@Controller('recurring')
@UseGuards(JwtAuthGuard)
export class RecurringController {
  constructor(private readonly recurringService: RecurringService) {}

  @Post()
  @ApiOperation({ summary: 'Create a recurring transaction rule' })
  create(
    @GetUser('id') userId: string,
    @Body() createDto: CreateRecurringRuleDto,
  ) {
    return this.recurringService.create(userId, createDto);
  }

  @Get()
  @ApiOperation({ summary: "List the signed-in user's recurring rules" })
  findAll(@GetUser('id') userId: string) {
    return this.recurringService.findAll(userId);
  }

  @Get(':id')
  findOne(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.recurringService.findOne(userId, id);
  }

  @Patch(':id')
  update(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() updateDto: UpdateRecurringRuleDto,
  ) {
    return this.recurringService.update(userId, id, updateDto);
  }

  @Delete(':id')
  remove(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.recurringService.remove(userId, id);
  }
}
