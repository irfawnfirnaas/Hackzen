const swaggerJSDoc = require('swagger-jsdoc');

const swaggerOptions = {
  swaggerDefinition: {
    openapi: '3.0.0',
    info: {
      title: 'EduVision AI – Classroom Companion API',
      version: '1.0.0',
      description: 'API Documentation for the EduVision AI accessible study companion backend platform.',
      contact: {
        name: 'EduVision Assistive Technologies Team'
      },
      servers: [
        {
          url: 'http://localhost:5000',
          description: 'Development Server'
        }
      ]
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token as: Bearer <JWT_TOKEN>'
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  apis: ['./src/routes/*.js'] // Location of routers containing inline swagger doc comments
};

const swaggerSpec = swaggerJSDoc(swaggerOptions);

module.exports = swaggerSpec;
