import swaggerJsdoc from 'swagger-jsdoc';
import specification from '../../docs/openapi.json' with { type: 'json' };

export const openapi = swaggerJsdoc({ definition: specification, apis: [], failOnErrors: true });
